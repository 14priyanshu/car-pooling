"""
Mock Stripe payment views.
In production, initialize a real PaymentIntent via stripe.PaymentIntent.create().

Mock Flow:
----------
1. POST /api/payments/create-intent/   → creates Payment record + fake client_secret
2. POST /api/payments/confirm/         → marks Payment as succeeded + Booking as confirmed
3. POST /api/payments/webhook/         → (production) Stripe sends real events here
"""
import uuid
from decimal import Decimal
from django.db import transaction
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from rides.models import Booking
from .models import Payment
from .serializers import PaymentSerializer


class CreatePaymentIntentView(APIView):
    """
    POST /api/payments/create-intent/
    Creates a Payment record and returns a mock client_secret.
    In production: calls stripe.PaymentIntent.create(amount, currency)

    Request: { "booking_id": 10 }
    Response: { "client_secret": "mock_pi_xxx_secret", "amount": "700.00", "currency": "INR" }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        booking_id = request.data.get('booking_id')
        # RACE-02: Atomic lock to prevent duplicate Payment creation
        with transaction.atomic():
            try:
                booking = Booking.objects.select_for_update().get(
                    pk=booking_id, passenger=request.user, status='pending'
                )
            except Booking.DoesNotExist:
                return Response({'error': 'Booking not found or already paid.'}, status=404)

            # Idempotency — return existing payment if already created
            payment, created = Payment.objects.get_or_create(
                booking=booking,
                defaults={
                    'amount': booking.total_price,
                    'stripe_payment_intent_id': f'mock_pi_{uuid.uuid4().hex[:16]}',
                    'stripe_client_secret': f'mock_pi_{uuid.uuid4().hex[:16]}_secret_{uuid.uuid4().hex[:8]}',
                }
            )

        return Response({
            'client_secret': payment.stripe_client_secret,
            'payment_id': payment.id,
            'amount': str(payment.amount),
            'currency': payment.currency,
        })


class ConfirmPaymentView(APIView):
    """
    POST /api/payments/confirm/
    Mock confirmation — marks payment succeeded and booking confirmed.
    In production, this is triggered by Stripe webhook (event: payment_intent.succeeded).

    Request: { "payment_id": 5 }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        payment_id = request.data.get('payment_id')
        # SEC-04: Only allow failure simulation in DEBUG mode
        from django.conf import settings as django_settings
        simulate_failure = (
            request.data.get('simulate_failure', False)
            and django_settings.DEBUG
        )

        try:
            payment = Payment.objects.select_related('booking').get(
                pk=payment_id, booking__passenger=request.user
            )
        except Payment.DoesNotExist:
            return Response({'error': 'Payment not found.'}, status=404)

        # SEC-02: Prevent double-confirm
        if payment.status == 'succeeded':
            return Response({'message': 'Payment already confirmed.', 'payment_status': 'succeeded'})
        if payment.status in ('failed', 'refunded'):
            return Response({'error': f'Payment is {payment.status}. Create a new payment.'}, status=400)

        with transaction.atomic():
            if simulate_failure:
                payment.status = 'failed'
                payment.save()
                return Response({'error': 'Payment failed (simulated).'}, status=400)

            payment.status = 'succeeded'
            payment.save()
            payment.booking.status = 'confirmed'
            payment.booking.save()

        # Notify via WebSocket
        try:
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync
            channel_layer = get_channel_layer()
            async_to_sync(channel_layer.group_send)(
                f'ride_{payment.booking.ride_id}',
                {
                    'type': 'booking_confirmed',
                    'booking_id': payment.booking.id,
                    'passenger': payment.booking.passenger.full_name,
                }
            )
        except Exception:
            pass

        return Response({
            'message': 'Payment successful! Booking confirmed.',
            'booking_id': payment.booking.id,
            'payment_status': payment.status,
        })


class PaymentListView(generics.ListAPIView):
    """GET /api/payments/ — user's payment history."""
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(
            booking__passenger=self.request.user
        ).select_related('booking', 'booking__ride').order_by('-created_at')
