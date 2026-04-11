"""
Management commands to run periodic tasks.
Usage: python manage.py run_periodic_tasks
"""
from django.core.management.base import BaseCommand
from rides.tasks import expire_stale_bookings, complete_past_rides


class Command(BaseCommand):
    help = 'Run periodic tasks: expire stale bookings and complete past rides'

    def handle(self, *args, **options):
        self.stdout.write('Expiring stale bookings...')
        expired = expire_stale_bookings()
        self.stdout.write(self.style.SUCCESS(f'  → Expired {expired} booking(s)'))

        self.stdout.write('Completing past rides...')
        completed = complete_past_rides()
        self.stdout.write(self.style.SUCCESS(f'  → Completed {completed} ride(s)'))

        self.stdout.write(self.style.SUCCESS('Done.'))
