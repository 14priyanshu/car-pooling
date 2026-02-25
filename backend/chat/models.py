"""
Chat models — messages linked to a ride's conversation thread.
Each ride has one group of messages between driver and all passengers.
"""
from django.db import models
from django.contrib.auth import get_user_model
from rides.models import Ride

User = get_user_model()


class Message(models.Model):
    ride = models.ForeignKey(Ride, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        db_table = 'chat_messages'
        ordering = ['timestamp']

    def __str__(self):
        return f'{self.sender.full_name} → ride#{self.ride_id}: {self.content[:40]}'
