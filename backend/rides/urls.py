from django.urls import path
from . import views

urlpatterns = [
    path('', views.RideListCreateView.as_view(), name='ride-list-create'),
    path('my/', views.MyRidesView.as_view(), name='my-rides'),
    path('<int:pk>/', views.RideDetailView.as_view(), name='ride-detail'),
    path('bookings/', views.BookingCreateView.as_view(), name='booking-create'),
    path('bookings/my/', views.MyBookingsView.as_view(), name='my-bookings'),
    path('bookings/<int:pk>/cancel/', views.CancelBookingView.as_view(), name='cancel-booking'),
    path('bookings/<int:booking_id>/review/', views.ReviewCreateView.as_view(), name='create-review'),
]
