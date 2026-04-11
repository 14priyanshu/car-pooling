"""
Rides and Bookings models.

Seat Decrement Strategy:
------------------------
Atomic seat reduction uses select_for_update() inside a transaction:

    with transaction.atomic():
        ride = Ride.objects.select_for_update().get(pk=ride_id)
        if ride.available_seats < seats_requested:
            raise ValidationError("Not enough seats")
        ride.available_seats = F('available_seats') - seats_requested
        ride.save()

This acquires a row-level lock on the Rides table row, meaning any
concurrent booking request for the same ride will WAIT until the first
transaction commits/rolls back — preventing overbooking.

F() expressions perform the arithmetic at DB level, avoiding the
read-modify-write race condition in application code.
"""
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.contrib.auth import get_user_model

User = get_user_model()


class Ride(models.Model):
    """
    Represents a ride posted by a driver.
    Seats available decreases as bookings are made.
    """
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('full', 'Full'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
    ]

    driver = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='posted_rides'
    )

    # Route
    from_city = models.CharField(max_length=100, db_index=True)
    to_city = models.CharField(max_length=100, db_index=True)
    from_address = models.CharField(max_length=255, blank=True)
    to_address = models.CharField(max_length=255, blank=True)
    from_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    from_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    to_lat = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    to_lng = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    # Schedule
    departure_date = models.DateField(db_index=True)
    departure_time = models.TimeField()
    estimated_arrival_time = models.TimeField(null=True, blank=True)

    # Seating & pricing
    total_seats = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(8)]
    )
    available_seats = models.PositiveSmallIntegerField()
    price_per_seat = models.DecimalField(
        max_digits=8, decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    # Preferences (mirrors DriverProfile but can be per-ride)
    preferences = models.JSONField(default=list, blank=True)
    # e.g. ["ac", "music"]

    # Description / notes
    description = models.TextField(blank=True)

    # Back seat limit — owner can restrict max passengers at the back
    max_back_seat = models.PositiveSmallIntegerField(
        default=2, validators=[MinValueValidator(1), MaxValueValidator(3)],
        help_text='Maximum passengers allowed at the back seat'
    )

    # Booking mode
    instant_booking = models.BooleanField(
        default=True,
        help_text='True = instant confirmation, False = owner approval required'
    )
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='active', db_index=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'rides'
        ordering = ['departure_date', 'departure_time']
        indexes = [
            models.Index(fields=['from_city', 'to_city', 'departure_date']),
            models.Index(fields=['status', 'departure_date']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(available_seats__gte=0),
                name='seats_cannot_be_negative',
            ),
            models.CheckConstraint(
                condition=models.Q(available_seats__lte=models.F('total_seats')),
                name='seats_cannot_exceed_total',
            ),
        ]

    def save(self, *args, **kwargs):
        if not self.pk:
            self.available_seats = self.total_seats
        # Auto-mark as full
        if self.available_seats == 0 and self.status == 'active':
            self.status = 'full'
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.from_city} → {self.to_city} on {self.departure_date}'


class Booking(models.Model):
    """
    A passenger's booking for a specific ride.
    seats_booked decreases ride.available_seats atomically.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending Payment'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
        ('expired', 'Expired'),
    ]

    ride = models.ForeignKey(
        Ride, on_delete=models.CASCADE, related_name='bookings'
    )
    passenger = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='bookings'
    )
    seats_booked = models.PositiveSmallIntegerField(
        default=1, validators=[MinValueValidator(1), MaxValueValidator(4)]
    )
    total_price = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True
    )
    expires_at = models.DateTimeField(
        null=True, blank=True,
        help_text='Pending bookings expire after 15 minutes if unpaid.'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'bookings'

    def __str__(self):
        return f'Booking#{self.pk}: {self.passenger.full_name} on ride#{self.ride_id}'


class Review(models.Model):
    """Post-ride rating left by passenger for driver or vice versa."""
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_given')
    reviewed = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_received')
    booking = models.OneToOneField(Booking, on_delete=models.CASCADE, related_name='review')
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'reviews'

    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        # Only recalculate rating on new review creation
        if is_new:
            from django.db.models import Avg
            avg = Review.objects.filter(reviewed=self.reviewed).aggregate(
                avg=Avg('rating')
            )['avg']
            if avg is not None:
                self.reviewed.rating = round(avg, 2)
                self.reviewed.save(update_fields=['rating'])
