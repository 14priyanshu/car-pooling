"""
URL configuration for carpool project.
Includes admin API endpoints for the admin panel.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

from accounts.views import AdminUserListView, AdminBlockUserView, AdminUnblockUserView
from rides.views import AdminRideListView, AdminRideDeleteView, AdminBookingListView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/rides/', include('rides.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/chat/', include('chat.urls')),

    # Admin API endpoints (used by frontend AdminPanel)
    path('api/admin/users/', AdminUserListView.as_view(), name='admin-users'),
    path('api/admin/users/<int:pk>/block/', AdminBlockUserView.as_view(), name='admin-block-user'),
    path('api/admin/users/<int:pk>/unblock/', AdminUnblockUserView.as_view(), name='admin-unblock-user'),
    path('api/admin/rides/', AdminRideListView.as_view(), name='admin-rides'),
    path('api/admin/rides/<int:pk>/', AdminRideDeleteView.as_view(), name='admin-ride-delete'),
    path('api/admin/bookings/', AdminBookingListView.as_view(), name='admin-bookings'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
