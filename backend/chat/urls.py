from django.urls import path
from rest_framework import generics, permissions
from rest_framework.response import Response
from .models import Message
from rest_framework import serializers


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'sender_name', 'content', 'timestamp', 'is_read']


class ChatHistoryView(generics.ListAPIView):
    """GET /api/chat/<ride_id>/messages/ — recent messages for a ride."""
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        ride_id = self.kwargs['ride_id']
        return Message.objects.filter(ride_id=ride_id).select_related('sender').order_by('timestamp')


urlpatterns = [
    path('<int:ride_id>/messages/', ChatHistoryView.as_view(), name='chat-history'),
]
