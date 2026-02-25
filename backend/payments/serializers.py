from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    booking_id = serializers.IntegerField(source='booking.id', read_only=True)
    ride_info = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = [
            'id', 'booking_id', 'ride_info',
            'amount', 'currency', 'status',
            'stripe_payment_intent_id', 'created_at',
        ]

    def get_ride_info(self, obj):
        ride = obj.booking.ride
        return {
            'from': ride.from_city,
            'to': ride.to_city,
            'date': str(ride.departure_date),
        }
