from django.contrib import admin
from django.contrib.auth import get_user_model
from .models import DriverProfile, OTPVerification

User = get_user_model()


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'full_name', 'email', 'phone',
        'is_email_verified', 'is_phone_verified', 'is_blocked',
        'is_staff', 'date_joined'
    ]
    list_filter = ['is_email_verified', 'is_phone_verified', 'is_blocked', 'is_staff']
    search_fields = ['email', 'full_name', 'phone']
    readonly_fields = ['date_joined', 'last_login', 'password']
    actions = ['block_users', 'unblock_users']

    def block_users(self, request, queryset):
        queryset.update(is_blocked=True)
        self.message_user(request, f'{queryset.count()} user(s) blocked.')
    block_users.short_description = 'Block selected users'

    def unblock_users(self, request, queryset):
        queryset.update(is_blocked=False)
        self.message_user(request, f'{queryset.count()} user(s) unblocked.')
    unblock_users.short_description = 'Unblock selected users'


@admin.register(DriverProfile)
class DriverProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'car_model', 'car_number', 'is_active_driver']
    search_fields = ['user__email', 'car_number', 'car_model']
    list_filter = ['is_active_driver']


@admin.register(OTPVerification)
class OTPAdmin(admin.ModelAdmin):
    list_display = ['user', 'otp_type', 'code', 'expiry', 'is_used', 'created_at']
    readonly_fields = ['created_at']
    list_filter = ['otp_type', 'is_used']
