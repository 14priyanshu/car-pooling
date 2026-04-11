"""
Django Channels WebSocket consumer for real-time chat and seat updates.

How it works:
-------------
1. Client connects via ws://backend/ws/ride/<ride_id>/
2. JWT token is passed in the URL: ws://.../<ride_id>/?token=<access_token>
3. Consumer validates token, adds socket to group 'ride_<ride_id>'
4. Messages in group are broadcast to all connected clients in that room

Events:
  - chat_message    → new chat message (passenger ↔ driver)
  - seat_update     → available_seats changed after a booking
  - booking_confirmed → a booking was confirmed after payment
"""
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError

User = get_user_model()


class RideChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.ride_id = self.scope['url_route']['kwargs']['ride_id']
        self.room_group_name = f'ride_{self.ride_id}'

        # JWT Authentication from query string
        query_string = self.scope.get('query_string', b'').decode()
        params = dict(p.split('=') for p in query_string.split('&') if '=' in p)
        token = params.get('token', '')

        self.user = await self._get_user_from_token(token)
        if not self.user:
            await self.close(code=4001)
            return

        # Verify user has access (driver or confirmed passenger)
        if not await self._has_ride_access(self.user, self.ride_id):
            await self.close(code=4003)
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        # Send last 20 messages on connect
        messages = await self._get_recent_messages(self.ride_id)
        await self.send(text_data=json.dumps({
            'type': 'history',
            'messages': messages,
        }))

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(
                self.room_group_name, self.channel_name
            )

    async def receive(self, text_data):
        """Incoming message from this WebSocket client."""
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        msg_type = data.get('type', 'chat_message')

        if msg_type == 'chat_message':
            content = data.get('message', '').strip()
            if not content:
                return
            # EDGE-04: Enforce max message length
            if len(content) > 2000:
                content = content[:2000]

            # Save to DB
            message = await self._save_message(
                self.user, self.ride_id, content
            )

            # Broadcast to group
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'chat_message',
                    'message': content,
                    'sender_id': self.user.id,
                    'sender_name': self.user.full_name,
                    'timestamp': str(message.timestamp),
                    'message_id': message.id,
                }
            )

    # ─── Group message handlers ───────────────────────────────────────────────

    async def chat_message(self, event):
        """Relay chat_message event to this WebSocket client."""
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'message': event['message'],
            'sender_id': event['sender_id'],
            'sender_name': event['sender_name'],
            'timestamp': event['timestamp'],
            'message_id': event['message_id'],
        }))

    async def seat_update(self, event):
        """Relay seat_update event (triggered by booking view)."""
        await self.send(text_data=json.dumps({
            'type': 'seat_update',
            'ride_id': event['ride_id'],
            'available_seats': event['available_seats'],
        }))

    async def booking_confirmed(self, event):
        """Relay booking_confirmed event (triggered by payment view)."""
        await self.send(text_data=json.dumps({
            'type': 'booking_confirmed',
            'booking_id': event['booking_id'],
            'passenger': event['passenger'],
        }))

    # ─── DB helpers ──────────────────────────────────────────────────────────

    @database_sync_to_async
    def _get_user_from_token(self, token_str):
        try:
            token = AccessToken(token_str)
            user_id = token['user_id']
            return User.objects.get(id=user_id, is_active=True)
        except (TokenError, User.DoesNotExist):
            return None

    @database_sync_to_async
    def _has_ride_access(self, user, ride_id):
        from rides.models import Ride, Booking
        # Driver always has access
        if Ride.objects.filter(pk=ride_id, driver=user).exists():
            return True
        # Confirmed passenger has access
        return Booking.objects.filter(
            ride_id=ride_id, passenger=user, status='confirmed'
        ).exists()

    @database_sync_to_async
    def _save_message(self, user, ride_id, content):
        from .models import Message
        return Message.objects.create(
            sender=user, ride_id=ride_id, content=content
        )

    @database_sync_to_async
    def _get_recent_messages(self, ride_id):
        from .models import Message
        msgs = Message.objects.filter(ride_id=ride_id).select_related('sender').order_by('-timestamp')[:20]
        return [
            {
                'message_id': m.id,
                'message': m.content,
                'sender_id': m.sender_id,
                'sender_name': m.sender.full_name,
                'timestamp': str(m.timestamp),
            }
            for m in reversed(list(msgs))
        ]
