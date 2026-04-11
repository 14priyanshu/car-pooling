"""
Periodic tasks for ride and booking lifecycle management.
Run via Celery beat, Django management command, or cron job.

Usage:
  # As management command:
  python manage.py expire_bookings
  python manage.py complete_rides

  # As Celery tasks (if Celery is configured):
  from rides.tasks import expire_stale_bookings, complete_past_rides
"""
import logging
from datetime import timedelta
from django.utils import timezone
from django.db import transaction
from django.db.models import F

logger = logging.getLogger(__name__)


def expire_stale_bookings():
    """
    LOGIC-01 Fix: Expire pending bookings that have passed their expiry time.
    Restores seats atomically so they become available for other users.
    Should run every 1-2 minutes via cron/Celery.
    """
    from .models import Booking, Ride

    expired_bookings = Booking.objects.filter(
        status='pending',
        expires_at__lt=timezone.now(),
    ).select_related('ride')

    count = 0
    for booking in expired_bookings:
        with transaction.atomic():
            # Re-fetch with lock to prevent race conditions
            locked_booking = (
                Booking.objects
                .select_for_update()
                .filter(pk=booking.pk, status='pending')
                .first()
            )
            if not locked_booking:
                continue

            locked_booking.status = 'expired'
            locked_booking.save(update_fields=['status'])

            # Restore seats
            Ride.objects.filter(pk=locked_booking.ride_id).update(
                available_seats=F('available_seats') + locked_booking.seats_booked
            )
            # Re-activate if was full
            Ride.objects.filter(
                pk=locked_booking.ride_id, status='full'
            ).update(status='active')

            count += 1

    if count:
        logger.info(f'Expired {count} stale booking(s) and restored seats.')
    return count


def complete_past_rides():
    """
    LOGIC-02 Fix: Auto-complete rides whose departure date+time has passed.
    Also marks their confirmed bookings as completed (enabling reviews).
    Should run every 30-60 minutes via cron/Celery.
    """
    from .models import Ride, Booking

    cutoff = timezone.now() - timedelta(hours=2)  # 2-hour buffer after departure

    # Find active/full rides that have departed
    past_rides = Ride.objects.filter(
        status__in=['active', 'full'],
        departure_date__lt=cutoff.date(),
    )

    ride_count = past_rides.count()
    if ride_count == 0:
        return 0

    # Get IDs before updating (for booking update)
    ride_ids = list(past_rides.values_list('pk', flat=True))

    # Mark rides as completed
    past_rides.update(status='completed')

    # Mark confirmed bookings as completed (enables reviews)
    booking_count = Booking.objects.filter(
        ride_id__in=ride_ids,
        status='confirmed',
    ).update(status='completed')

    # Expire any remaining pending bookings
    expired_count = Booking.objects.filter(
        ride_id__in=ride_ids,
        status='pending',
    ).update(status='expired')

    logger.info(
        f'Completed {ride_count} ride(s), '
        f'{booking_count} booking(s) marked completed, '
        f'{expired_count} pending booking(s) expired.'
    )
    return ride_count
