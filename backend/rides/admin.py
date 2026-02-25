from django.contrib import admin
from .models import Ride, Booking, Review


@admin.register(Ride)
class RideAdmin(admin.ModelAdmin):
    list_display = ['id', 'driver', 'from_city', 'to_city', 'departure_date',
                    'available_seats', 'total_seats', 'price_per_seat', 'status']
    list_filter = ['status', 'departure_date']
    search_fields = ['from_city', 'to_city', 'driver__email']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ['id', 'passenger', 'ride', 'seats_booked', 'total_price', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['passenger__email', 'ride__from_city', 'ride__to_city']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['reviewer', 'reviewed', 'rating', 'created_at']
    list_filter = ['rating']
