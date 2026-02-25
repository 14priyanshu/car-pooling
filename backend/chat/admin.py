from django.contrib import admin
from .models import Message


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ['id', 'sender', 'ride', 'content', 'timestamp']
    list_filter = ['ride']
    search_fields = ['sender__email', 'content']
