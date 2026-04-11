"""Chat URL configuration — REST endpoints only (WebSocket routes in routing.py)."""
from django.urls import path
from .views import ChatHistoryView

urlpatterns = [
    path('<int:ride_id>/messages/', ChatHistoryView.as_view(), name='chat-history'),
]
