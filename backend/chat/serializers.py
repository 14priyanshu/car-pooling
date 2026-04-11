"""Chat serializers — message data for REST API responses."""
from rest_framework import serializers
from .models import Message


class MessageSerializer(serializers.ModelSerializer):
    """
    Includes sender_id for frontend to identify own messages.
    Both REST API and WebSocket normalize to this shape.
    """
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)
    sender_id = serializers.IntegerField(source='sender.id', read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'sender_id', 'sender_name', 'content', 'timestamp', 'is_read']
