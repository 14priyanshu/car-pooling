"""Serializers for rides, bookings, and reviews."""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from accounts.serializers import UserSerializer
from .models import Ride, Booking, Review

User = get_user_model()


class RideDriverSerializer(serializers.ModelSerializer):
    """Minimal driver info shown on each ride card."""
    profile_picture_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'full_name', 'rating', 'profile_picture_url', 'total_rides']

    def get_profile_picture_url(self, obj):
        request = self.context.get('request')
        if obj.profile_picture and request:
            return request.build_absolute_uri(obj.profile_picture.url)
        return None


class RideSerializer(serializers.ModelSerializer):
    """Full ride details with nested driver info."""
    driver = RideDriverSerializer(read_only=True)
    is_booked_by_me = serializers.SerializerMethodField()
    duration_estimate = serializers.SerializerMethodField()

    class Meta:
        model = Ride
        fields = [
            'id', 'driver',
            'from_city', 'to_city', 'from_address', 'to_address',
            'from_lat', 'from_lng', 'to_lat', 'to_lng',
            'departure_date', 'departure_time', 'estimated_arrival_time',
            'total_seats', 'available_seats', 'price_per_seat',
            'max_back_seat', 'instant_booking',
            'preferences', 'description', 'status',
            'is_booked_by_me', 'duration_estimate',
            'created_at',
        ]
        read_only_fields = [
            'id', 'driver', 'available_seats', 'status', 'created_at',
        ]

    def get_is_booked_by_me(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Booking.objects.filter(
                ride=obj, passenger=request.user
            ).exclude(status='cancelled').exists()
        return False

    def get_duration_estimate(self, obj):
        """Simple string estimate (real app would call Maps API)."""
        if obj.departure_time and obj.estimated_arrival_time:
            from datetime import datetime, date, timedelta
            dep = datetime.combine(date.today(), obj.departure_time)
            arr = datetime.combine(date.today(), obj.estimated_arrival_time)
            diff = arr - dep
            # Handle overnight rides (arrival is next day)
            if diff.total_seconds() < 0:
                diff += timedelta(days=1)
            total_minutes = int(diff.total_seconds()) // 60
            hours, minutes = divmod(total_minutes, 60)
            if hours:
                return f'{hours}h {minutes}m'
            return f'{minutes}m'
        return None


class CreateRideSerializer(serializers.ModelSerializer):
    """Used for POST /api/rides/ — driver posts a new ride."""

    class Meta:
        model = Ride
        fields = [
            'from_city', 'to_city', 'from_address', 'to_address',
            'from_lat', 'from_lng', 'to_lat', 'to_lng',
            'departure_date', 'departure_time', 'estimated_arrival_time',
            'total_seats', 'price_per_seat',
            'max_back_seat', 'instant_booking',
            'preferences', 'description',
        ]

    def validate_total_seats(self, value):
        if value < 1 or value > 8:
            raise serializers.ValidationError('Seats must be between 1 and 8.')
        return value

    def validate_price_per_seat(self, value):
        if value <= 0:
            raise serializers.ValidationError('Price must be greater than zero.')
        if value > 50000:
            raise serializers.ValidationError('Price per seat cannot exceed ₹50,000.')
        return value

    def validate_departure_date(self, value):
        from datetime import date
        if value < date.today():
            raise serializers.ValidationError('Departure date cannot be in the past.')
        return value

    def validate(self, attrs):
        # VAL-05: from and to city cannot be the same
        from_city = attrs.get('from_city', '').strip().lower()
        to_city = attrs.get('to_city', '').strip().lower()
        if from_city and to_city and from_city == to_city:
            raise serializers.ValidationError(
                {'to_city': 'Destination city cannot be the same as departure city.'}
            )
        return attrs

    def create(self, validated_data):
        # VAL-01: Require driver profile to post a ride
        user = self.context['request'].user
        try:
            user.driver_profile
        except Exception:
            raise serializers.ValidationError(
                'You need to create a driver profile before posting rides.'
            )
        validated_data['driver'] = user
        return super().create(validated_data)


class BookingSerializer(serializers.ModelSerializer):
    """Booking details with nested ride and passenger info."""
    ride = RideSerializer(read_only=True)
    passenger = UserSerializer(read_only=True)
    payment_status = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id', 'ride', 'passenger', 'seats_booked',
            'total_price', 'status', 'payment_status', 'created_at',
        ]
        read_only_fields = ['id', 'ride', 'passenger', 'total_price', 'status', 'created_at']

    def get_payment_status(self, obj):
        if hasattr(obj, 'payment'):
            return obj.payment.status
        return 'unpaid'


class CreateBookingSerializer(serializers.Serializer):
    """
    POST /api/bookings/
    Validates requested seats against available_seats BEFORE the atomic
    transaction to give fast validation errors without hitting the DB lock.
    """
    ride_id = serializers.IntegerField()
    seats_booked = serializers.IntegerField(min_value=1, max_value=4)

    def validate(self, attrs):
        from .models import Ride
        try:
            ride = Ride.objects.get(pk=attrs['ride_id'], status='active')
        except Ride.DoesNotExist:
            raise serializers.ValidationError({'ride_id': 'Ride not found or not active.'})

        if ride.available_seats < attrs['seats_booked']:
            raise serializers.ValidationError({
                'seats_booked': f'Only {ride.available_seats} seat(s) available.'
            })

        # Don't let driver book their own ride
        request = self.context.get('request')
        if request and ride.driver_id == request.user.id:
            raise serializers.ValidationError({'ride_id': 'Cannot book your own ride.'})

        # Prevent duplicate booking
        if request and Booking.objects.filter(
            ride=ride, passenger=request.user
        ).exclude(status__in=['cancelled', 'expired']).exists():
            raise serializers.ValidationError({'ride_id': 'You already booked this ride.'})

        # VAL-04: Limit active bookings to prevent seat hoarding
        if request:
            active_count = Booking.objects.filter(
                passenger=request.user,
                status__in=['pending', 'confirmed'],
            ).count()
            if active_count >= 10:
                raise serializers.ValidationError(
                    'Maximum 10 active bookings allowed. Cancel or complete existing ones first.'
                )

        attrs['ride'] = ride
        return attrs


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source='reviewer.full_name', read_only=True)

    class Meta:
        model = Review
        fields = ['id', 'reviewer_name', 'rating', 'comment', 'created_at']
        read_only_fields = ['id', 'reviewer_name', 'created_at']
