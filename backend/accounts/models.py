"""
Custom User model and related models for the carpooling platform.

OTP Flow:
---------
1. User registers → random 6-digit OTP generated via secrets.randbelow()
2. OTP stored in OTPVerification table with expiry = now + 5 minutes
3. OTP also emailed and SMS'd to user
4. User submits OTP → backend checks: code matches + not expired + not used
5. On success: mark OTP used, mark user email/phone verified
6. User cannot login (JWT not issued) until both verified

Race conditions: OTP table uses select_for_update() during verification
to prevent double-use of same OTP.
"""
import secrets
from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.utils import timezone
from datetime import timedelta
from django.conf import settings


class UserManager(BaseUserManager):
    """Custom manager for email-based authentication."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_email_verified', True)
        extra_fields.setdefault('is_phone_verified', True)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """
    Custom User model using email as the primary identifier.
    Extends default auth with phone, verification flags, and profile data.
    """
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, unique=True, db_index=True)
    profile_picture = models.ImageField(
        upload_to='profile_pictures/', null=True, blank=True
    )
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_blocked = models.BooleanField(default=False)
    is_email_verified = models.BooleanField(default=False)
    is_phone_verified = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)
    last_login = models.DateTimeField(null=True, blank=True)

    # Rating system
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=5.00)
    total_rides = models.PositiveIntegerField(default=0)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name', 'phone']

    class Meta:
        db_table = 'users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'

    def __str__(self):
        return f'{self.full_name} ({self.email})'

    @property
    def is_verified(self):
        """User can login only when both email and phone are verified."""
        return self.is_email_verified and self.is_phone_verified

    @property
    def profile_picture_url(self):
        if self.profile_picture:
            return self.profile_picture.url
        return None


class DriverProfile(models.Model):
    """
    Extended profile for users who post rides (drivers).
    One-to-one with User. Created when user first posts a ride or
    chooses to become a driver in their profile.
    """
    PREFERENCE_CHOICES = [
        ('ac', 'Air Conditioned'),
        ('music', 'Music Allowed'),
        ('pets', 'Pets Allowed'),
        ('smoking', 'Smoking Allowed'),
        ('luggage', 'Luggage Allowed'),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name='driver_profile'
    )
    car_model = models.CharField(max_length=100)
    car_number = models.CharField(max_length=20, unique=True)
    car_color = models.CharField(max_length=50, blank=True)
    car_image = models.ImageField(
        upload_to='car_images/', null=True, blank=True
    )

    # Comfort preferences stored as JSON list
    preferences = models.JSONField(default=list, blank=True)
    # e.g. ["ac", "music"]  from PREFERENCE_CHOICES above

    is_active_driver = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'driver_profiles'

    def __str__(self):
        return f'Driver: {self.user.full_name} — {self.car_model} ({self.car_number})'

    def has_preference(self, pref):
        return pref in self.preferences


class OTPVerification(models.Model):
    """
    Stores OTP codes with expiry for email and phone verification,
    and also for password reset.

    OTP Generation:
    ---------------
    Using secrets.randbelow(10**6) which gives cryptographically
    secure random 6-digit codes (padded with leading zeros).
    NOT using random.randint() — that is NOT cryptographically secure.

    Expiry:
    -------
    expiry field set to now() + 5 minutes at creation time.
    Verification endpoint checks: timezone.now() < otp.expiry
    Expired OTPs are rejected and a new one must be requested.

    Storage:
    --------
    Stored in PostgreSQL with DB-level index on (user, otp_type).
    Could also be stored in Redis with TTL — here we use DB for
    simplicity and auditability. Both approaches are shown.
    """
    OTP_TYPES = [
        ('email', 'Email Verification'),
        ('phone', 'Phone Verification'),
        ('password_reset', 'Password Reset'),
    ]

    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='otps'
    )
    otp_type = models.CharField(max_length=20, choices=OTP_TYPES)
    code = models.CharField(max_length=6)
    expiry = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'otp_verifications'
        indexes = [
            models.Index(fields=['user', 'otp_type']),
        ]

    def save(self, *args, **kwargs):
        if not self.pk:
            # Generate OTP and set expiry on first save
            self.code = str(secrets.randbelow(10**6)).zfill(6)
            self.expiry = timezone.now() + timedelta(
                minutes=getattr(settings, 'OTP_EXPIRY_MINUTES', 5)
            )
        super().save(*args, **kwargs)

    def is_valid(self):
        """Check OTP is not expired and not already used."""
        return not self.is_used and timezone.now() < self.expiry

    def mark_used(self):
        self.is_used = True
        self.save(update_fields=['is_used'])

    def __str__(self):
        return f'OTP({self.otp_type}) for {self.user.email} — expires {self.expiry}'


class PasswordResetToken(models.Model):
    """Secure token for password reset (sent as link in email)."""
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    token = models.CharField(max_length=64, unique=True)
    expiry = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.pk:
            self.token = secrets.token_urlsafe(32)
            self.expiry = timezone.now() + timedelta(hours=1)
        super().save(*args, **kwargs)

    def is_valid(self):
        return not self.is_used and timezone.now() < self.expiry

    class Meta:
        db_table = 'password_reset_tokens'
