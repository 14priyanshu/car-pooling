"""
Rides & Bookings views.

Atomic Booking:
---------------
When a passenger books a ride, we use a database transaction with
select_for_update() to lock the ride row, check seats, decrement, and
create a booking — all atomically. PostgreSQL enforces the row-level
lock, so concurrent requests wait for each other, preventing double-booking.

Example sequence for 2 concurrent requests (both requesting last seat):
  Req1: BEGIN; SELECT * FROM rides WHERE id=5 FOR UPDATE; → gets lock
  Req2: BEGIN; SELECT * FROM rides WHERE id=5 FOR UPDATE; → WAITS
  Req1: available_seats=1, books it, available_seats=0; COMMIT
  Req2: Gets lock, sees available_seats=0, returns 400 "No seats"
"""
from datetime import date, timedelta
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from rest_framework import generics, status, permissions, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.pagination import PageNumberPagination

from .models import Ride, Booking, Review
from .serializers import (
    RideSerializer, CreateRideSerializer,
    BookingSerializer, CreateBookingSerializer,
    ReviewSerializer,
)


class RidePagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


class RideListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/rides/         — list rides (search + filter + paginate)
    POST /api/rides/         — driver creates a new ride

    Query params:
      ?from_city=Delhi&to_city=Mumbai&date=2025-03-01
      &min_price=100&max_price=500
      &sort_by=price_asc|price_desc|departure|rating

    Example response:
    {
        "count": 3,
        "next": null,
        "previous": null,
        "results": [
            {
                "id": 1,
                "driver": { "full_name": "John", "rating": "4.80" },
                "from_city": "Delhi",
                "to_city": "Mumbai",
                "departure_date": "2025-03-01",
                "departure_time": "06:00:00",
                "available_seats": 3,
                "price_per_seat": "350.00",
                ...
            }
        ]
    }
    """
    pagination_class = RidePagination

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CreateRideSerializer
        return RideSerializer

    def get_queryset(self):
        # LOGIC-05: Exclude past rides by default
        qs = Ride.objects.select_related('driver').filter(
            status='active',
            departure_date__gte=date.today(),
        )

        params = self.request.query_params
        from_city = params.get('from_city', '').strip()
        to_city = params.get('to_city', '').strip()
        date = params.get('date', '').strip()
        min_price = params.get('min_price')
        max_price = params.get('max_price')
        sort_by = params.get('sort_by', 'departure')

        if from_city:
            qs = qs.filter(from_city__icontains=from_city)
        if to_city:
            qs = qs.filter(to_city__icontains=to_city)
        if date:
            qs = qs.filter(departure_date=date)
        if min_price:
            qs = qs.filter(price_per_seat__gte=min_price)
        if max_price:
            qs = qs.filter(price_per_seat__lte=max_price)

        # Only show rides with available seats
        qs = qs.filter(available_seats__gt=0)

        # Sorting
        sort_map = {
            'price_asc': 'price_per_seat',
            'price_desc': '-price_per_seat',
            'departure': 'departure_time',
            'rating': '-driver__rating',
        }
        qs = qs.order_by(sort_map.get(sort_by, 'departure_time'))
        return qs

    def create(self, request, *args, **kwargs):
        serializer = CreateRideSerializer(
            data=request.data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        ride = serializer.save()
        return Response(
            RideSerializer(ride, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class RideDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/rides/:id/   — ride detail
    PATCH  /api/rides/:id/   — driver can update (before any bookings)
    DELETE /api/rides/:id/   — driver can cancel
    """
    queryset = Ride.objects.select_related('driver').all()
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return CreateRideSerializer
        return RideSerializer

    def update(self, request, *args, **kwargs):
        ride = self.get_object()
        if ride.driver != request.user:
            return Response({'error': 'Not your ride.'}, status=403)
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        ride = self.get_object()
        if ride.driver != request.user:
            return Response({'error': 'Not your ride.'}, status=403)
        ride.status = 'cancelled'
        ride.save()
        # Cancel ALL active bookings (pending + confirmed)
        ride.bookings.filter(status__in=['confirmed', 'pending']).update(status='cancelled')
        return Response({'message': 'Ride cancelled.'})


class BookingCreateView(generics.CreateAPIView):
    """
    POST /api/bookings/
    Creates a booking with ATOMIC seat decrement.
    On success, triggers a real-time WebSocket notification via Channels.

    Request:
    { "ride_id": 1, "seats_booked": 2 }

    Response 201:
    {
        "id": 10,
        "ride": { ... },
        "seats_booked": 2,
        "total_price": "700.00",
        "status": "pending"
    }
    """
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, *args, **kwargs):
        serializer = CreateBookingSerializer(
            data=request.data, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)

        ride = serializer.validated_data['ride']
        seats_requested = serializer.validated_data['seats_booked']

        with transaction.atomic():
            # Lock the ride row — prevents concurrent overbooking
            ride = Ride.objects.select_for_update().get(pk=ride.pk)

            if ride.available_seats < seats_requested:
                return Response(
                    {'error': f'Only {ride.available_seats} seat(s) left.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            total_price = ride.price_per_seat * seats_requested

            booking = Booking.objects.create(
                ride=ride,
                passenger=request.user,
                seats_booked=seats_requested,
                total_price=total_price,
                status='pending',
                expires_at=timezone.now() + timedelta(minutes=15),
            )

            # Decrement atomically via F() expression
            ride.available_seats = F('available_seats') - seats_requested
            ride.save(update_fields=['available_seats'])
            ride.refresh_from_db()

            if ride.available_seats == 0:
                ride.status = 'full'
                ride.save(update_fields=['status'])

        # Fire WebSocket notification for real-time seat update
        self._notify_seat_update(ride.id, ride.available_seats)

        return Response(
            BookingSerializer(booking, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    def _notify_seat_update(self, ride_id, available_seats):
        """Push WebSocket message to ride's channel group."""
        try:
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f'ride_{ride_id}',
                {
                    'type': 'seat_update',
                    'available_seats': available_seats,
                    'ride_id': ride_id,
                }
            )
        except Exception as e:
            print(f'[WS] Seat update notification failed: {e}')


class MyBookingsView(generics.ListAPIView):
    """
    GET /api/bookings/my/   — list current user's bookings
    """
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Booking.objects
            .filter(passenger=self.request.user)
            .select_related('ride', 'ride__driver', 'passenger', 'payment')
            .order_by('-created_at')
        )


class CancelBookingView(APIView):
    """
    POST /api/bookings/:id/cancel/
    Cancels booking and restores seats atomically.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            booking = Booking.objects.select_related('ride').get(
                pk=pk, passenger=request.user
            )
        except Booking.DoesNotExist:
            return Response({'error': 'Booking not found.'}, status=404)

        if booking.status in ('cancelled', 'completed'):
            return Response(
                {'error': f'Cannot cancel a {booking.status} booking.'}, status=400
            )

        with transaction.atomic():
            # Lock booking to prevent double-cancel race condition
            booking = Booking.objects.select_for_update().get(pk=pk, passenger=request.user)
            if booking.status in ('cancelled', 'completed'):
                return Response(
                    {'error': f'Cannot cancel a {booking.status} booking.'}, status=400
                )
            booking.status = 'cancelled'
            booking.save(update_fields=['status'])
            # Restore seats atomically
            Ride.objects.filter(pk=booking.ride_id).update(
                available_seats=F('available_seats') + booking.seats_booked
            )
            # If ride was full, re-activate it
            Ride.objects.filter(pk=booking.ride_id, status='full').update(status='active')

            # LOGIC-04: Trigger refund if payment was made
            try:
                payment = booking.payment
                if payment.status == 'succeeded':
                    payment.status = 'refunded'
                    payment.save(update_fields=['status'])
            except Exception:
                pass  # No payment exists for this booking

        return Response({'message': 'Booking cancelled and seats restored.'})


class MyRidesView(generics.ListAPIView):
    """GET /api/rides/my/ — rides posted by authenticated driver."""
    serializer_class = RideSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Ride.objects.filter(driver=self.request.user).order_by('-created_at')


class ReviewCreateView(generics.CreateAPIView):
    """POST /api/bookings/:id/review/ — leave a review after a completed ride."""
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def create(self, request, booking_id):
        try:
            booking = Booking.objects.select_related('ride__driver').get(
                pk=booking_id, passenger=request.user, status='completed'
            )
        except Booking.DoesNotExist:
            return Response({'error': 'Completed booking not found.'}, status=404)

        if hasattr(booking, 'review'):
            return Response({'error': 'Already reviewed this ride.'}, status=400)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(
            reviewer=request.user,
            reviewed=booking.ride.driver,
            booking=booking,
        )
        return Response(serializer.data, status=201)


# ─── Admin API Views ──────────────────────────────────────────────────────────

class AdminPagination(PageNumberPagination):
    """PERF-03: Bounded pagination for admin endpoints."""
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 200


class AdminRideListView(generics.ListAPIView):
    """GET /api/admin/rides/ — list all rides (admin only)."""
    serializer_class = RideSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = AdminPagination
    queryset = Ride.objects.select_related('driver').all().order_by('-created_at')


class AdminRideDeleteView(generics.DestroyAPIView):
    """DELETE /api/admin/rides/<pk>/ — delete a ride (admin only)."""
    queryset = Ride.objects.all()
    permission_classes = [permissions.IsAdminUser]


class AdminBookingListView(generics.ListAPIView):
    """GET /api/admin/bookings/ — list all bookings (admin only)."""
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAdminUser]
    pagination_class = AdminPagination
    queryset = (
        Booking.objects
        .select_related('ride', 'ride__driver', 'passenger')
        .all()
        .order_by('-created_at')
    )
