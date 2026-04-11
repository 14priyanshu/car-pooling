"""
Serializers for the accounts app.
Handles registration, login, profile, OTP, and password flows.
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from .models import DriverProfile, OTPVerification

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    """
    Validates and creates a new user.
    password2 is write-only (confirm password) — not stored.
    """
    password = serializers.CharField(
        write_only=True, required=True, validators=[validate_password]
    )
    password2 = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ['email', 'full_name', 'phone', 'password', 'password2']

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return attrs

    def validate_phone(self, value):
        import re
        value = value.strip()
        if not re.match(r'^\+[1-9]\d{6,14}$', value):
            raise serializers.ValidationError(
                'Phone must be in E.164 format (e.g. +919876543210). '
                '7–15 digits with country code.'
            )
        return value

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        return user


class UserSerializer(serializers.ModelSerializer):
    """Full user profile serializer."""
    profile_picture_url = serializers.SerializerMethodField()
    has_driver_profile = serializers.SerializerMethodField()
    is_verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'phone',
            'profile_picture', 'profile_picture_url',
            'is_email_verified', 'is_phone_verified', 'is_verified',
            'rating', 'total_rides', 'has_driver_profile',
            'date_joined',
        ]
        read_only_fields = [
            'id', 'email', 'is_email_verified', 'is_phone_verified',
            'is_verified', 'rating', 'total_rides', 'date_joined',
        ]

    def get_profile_picture_url(self, obj):
        request = self.context.get('request')
        if obj.profile_picture and request:
            return request.build_absolute_uri(obj.profile_picture.url)
        return None

    def get_has_driver_profile(self, obj):
        try:
            return obj.driver_profile is not None
        except DriverProfile.DoesNotExist:
            return False


class UpdateProfileSerializer(serializers.ModelSerializer):
    """Subset of fields users can update themselves."""

    class Meta:
        model = User
        fields = ['full_name', 'phone', 'profile_picture']

    def validate_phone(self, value):
        value = value.strip()
        if not value.startswith('+'):
            raise serializers.ValidationError(
                'Phone number must be in international format.'
            )
        # Check uniqueness excluding current user
        qs = User.objects.filter(phone=value).exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('Phone number already in use.')
        return value


class DriverProfileSerializer(serializers.ModelSerializer):
    """
    Car details and driver preferences.
    preferences is a list of strings from DriverProfile.PREFERENCE_CHOICES keys.
    Example: ["ac", "music", "luggage"]
    """
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    user_rating = serializers.DecimalField(
        source='user.rating', max_digits=3, decimal_places=2, read_only=True
    )

    class Meta:
        model = DriverProfile
        fields = [
            'id', 'user_name', 'user_rating',
            'car_model', 'car_number', 'car_color', 'car_image',
            'preferences', 'is_active_driver', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'user_name', 'user_rating', 'created_at', 'updated_at']

    def validate_preferences(self, value):
        valid = {p[0] for p in DriverProfile.PREFERENCE_CHOICES}
        for pref in value:
            if pref not in valid:
                raise serializers.ValidationError(
                    f'Invalid preference: {pref}. Valid choices: {list(valid)}'
                )
        return value


class OTPVerifySerializer(serializers.Serializer):
    """Validates OTP submission from the frontend."""
    email = serializers.EmailField()
    otp_type = serializers.ChoiceField(choices=['email', 'phone', 'password_reset'])
    code = serializers.CharField(min_length=6, max_length=6)


class ResendOTPSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp_type = serializers.ChoiceField(choices=['email', 'phone'])


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField()
    password = serializers.CharField(validators=[validate_password])
    password2 = serializers.CharField()

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField()
    new_password = serializers.CharField(validators=[validate_password])
    new_password2 = serializers.CharField()

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password2']:
            raise serializers.ValidationError({'new_password': 'Passwords do not match.'})
        return attrs


class LoginSerializer(serializers.Serializer):
    """Validates login input — email + password."""
    email = serializers.EmailField()
    password = serializers.CharField()


class AdminUserSerializer(serializers.ModelSerializer):
    """Serializer for admin panel user list — includes is_blocked field."""
    is_verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'full_name', 'phone',
            'is_email_verified', 'is_phone_verified', 'is_verified',
            'is_active', 'is_blocked', 'is_staff',
            'rating', 'total_rides', 'date_joined',
        ]
