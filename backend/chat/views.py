"""Chat views — REST API endpoints for chat history."""
from rest_framework import generics, permissions
from rides.models import Ride, Booking
from .models import Message
from .serializers import MessageSerializer


class ChatHistoryView(generics.ListAPIView):
    """
    GET /api/chat/<ride_id>/messages/
    Returns chat messages for a ride.

    Authorization: Only the ride driver or confirmed passengers
    can access the chat history (SEC-06 fix).
    """
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        ride_id = self.kwargs['ride_id']
        user = self.request.user

        # Authorization check — only driver or confirmed passenger
        is_driver = Ride.objects.filter(pk=ride_id, driver=user).exists()
        is_passenger = Booking.objects.filter(
            ride_id=ride_id, passenger=user, status='confirmed'
        ).exists()

        if not (is_driver or is_passenger):
            return Message.objects.none()

        return (
            Message.objects
            .filter(ride_id=ride_id)
            .select_related('sender')
            .order_by('timestamp')
        )
