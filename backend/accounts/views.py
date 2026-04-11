"""
Accounts views — Registration, OTP verification, Login, Profile, Password reset.

JWT Flow:
---------
1. POST /api/auth/register/ → creates inactive (unverified) user, sends OTPs
2. POST /api/auth/verify-otp/ → verifies OTP code, marks email/phone verified
3. POST /api/auth/login/ → checks credentials + is_verified, returns JWT pair
4. POST /api/auth/token/refresh/ → returns new access token using refresh token
5. POST /api/auth/logout/ → blacklists refresh token

Protected Routes:
-----------------
All views requiring @login use IsAuthenticated. The JWT middleware
automatically validates Bearer tokens on every request. Expired tokens
get a 401, which triggers the frontend Axios interceptor to refresh.
"""
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.contrib.auth import get_user_model
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .models import OTPVerification, DriverProfile, PasswordResetToken
from .serializers import (
    RegisterSerializer, UserSerializer, UpdateProfileSerializer,
    DriverProfileSerializer, OTPVerifySerializer, ResendOTPSerializer,
    ForgotPasswordSerializer, ResetPasswordSerializer, ChangePasswordSerializer,
    LoginSerializer, AdminUserSerializer,
)

User = get_user_model()


def send_email_otp(user, otp_obj):
    """Send OTP code via email. Uses SMTP in production, console in dev."""
    send_mail(
        subject='CarpoolApp — Your Verification Code',
        message=(
            f'Hi {user.full_name},\n\n'
            f'Your email verification code is: {otp_obj.code}\n'
            f'This code expires in 5 minutes.\n\n'
            f'Do not share this code with anyone.\n\n'
            f'— CarpoolApp Team'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def send_phone_otp(user, otp_obj):
    """
    Send OTP via Twilio SMS.
    For local dev: if TWILIO_ACCOUNT_SID is not set, just print the OTP.
    In production: configure Twilio credentials in .env
    """
    if not settings.TWILIO_ACCOUNT_SID:
        # DEV MODE — print to console
        print(f'[DEV] Phone OTP for {user.phone}: {otp_obj.code}')
        return

    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        client.messages.create(
            body=f'Your CarpoolApp verification code is: {otp_obj.code}. Expires in 5 minutes.',
            from_=settings.TWILIO_PHONE_NUMBER,
            to=user.phone,
        )
    except Exception as e:
        print(f'[ERROR] Twilio SMS failed: {e}')


class OTPRateThrottle(AnonRateThrottle):
    rate = '5/hour'
    scope = 'otp'


class RegisterView(generics.CreateAPIView):
    """
    POST /api/auth/register/
    Creates user, generates OTP for email + phone, sends both.
    User cannot login until both OTPs are verified.

    Request:
    {
        "email": "user@example.com",
        "full_name": "John Doe",
        "phone": "+919876543210",
        "password": "SecurePass123!",
        "password2": "SecurePass123!"
    }

    Response 201:
    {
        "message": "Registration successful. OTP sent to email and phone.",
        "user_id": 1,
        "email": "user@example.com"
    }
    """
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            user = serializer.save()

            # Generate and send Email OTP
            email_otp = OTPVerification.objects.create(
                user=user, otp_type='email'
            )
            # Generate and send Phone OTP
            phone_otp = OTPVerification.objects.create(
                user=user, otp_type='phone'
            )

        # Send OTPs outside transaction (network calls)
        try:
            send_email_otp(user, email_otp)
        except Exception as e:
            print(f'[ERROR] Email OTP failed: {e}')

        # INT-02: Wrap phone OTP in try/except to prevent ghost users on Twilio failure
        try:
            send_phone_otp(user, phone_otp)
        except Exception as e:
            print(f'[ERROR] Phone OTP failed: {e}')

        return Response({
            'message': 'Registration successful. OTP sent to email and phone.',
            'email': user.email,
        }, status=status.HTTP_201_CREATED)


class VerifyOTPView(generics.GenericAPIView):
    """
    POST /api/auth/verify-otp/
    Validates OTP code. select_for_update() prevents race conditions
    (double-use of the same OTP in concurrent requests).

    Request:
    {
        "email": "user@example.com",
        "otp_type": "email",   // or "phone"
        "code": "123456"
    }

    Response 200:
    {
        "message": "Email verified successfully.",
        "is_fully_verified": false,   // true when both email + phone done
        "tokens": { ... }             // only set when is_fully_verified=true
    }
    """
    serializer_class = OTPVerifySerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [OTPRateThrottle]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp_type = serializer.validated_data['otp_type']
        code = serializer.validated_data['code']

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # SEC-03: Don't reveal whether email exists
            return Response(
                {'message': f'{otp_type.capitalize()} verified successfully.',
                 'is_fully_verified': False},
                status=status.HTTP_200_OK,
            )

        # Use select_for_update to prevent concurrent verification
        with transaction.atomic():
            otp = (
                OTPVerification.objects
                .select_for_update()
                .filter(user=user, otp_type=otp_type, code=code)
                .order_by('-created_at')
                .first()
            )

            if not otp or not otp.is_valid():
                return Response(
                    {'error': 'Invalid or expired OTP. Please request a new one.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            otp.mark_used()

            # Update verification flags
            if otp_type == 'email':
                user.is_email_verified = True
                user.save(update_fields=['is_email_verified'])
            elif otp_type == 'phone':
                user.is_phone_verified = True
                user.save(update_fields=['is_phone_verified'])

        response_data = {
            'message': f'{otp_type.capitalize()} verified successfully.',
            'is_fully_verified': user.is_email_verified and user.is_phone_verified,
        }

        # Issue JWT tokens if both verifications done
        if user.is_email_verified and user.is_phone_verified:
            refresh = RefreshToken.for_user(user)
            response_data['tokens'] = {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            }

        return Response(response_data, status=status.HTTP_200_OK)


class ResendOTPView(generics.GenericAPIView):
    """
    POST /api/auth/resend-otp/
    Invalidates old OTPs and sends a fresh one.
    """
    serializer_class = ResendOTPSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [OTPRateThrottle]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        otp_type = serializer.validated_data['otp_type']

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # SEC-03: Don't reveal whether email exists
            return Response({'message': f'New OTP sent to your {otp_type}.'})

        # Invalidate existing OTPs of this type
        OTPVerification.objects.filter(
            user=user, otp_type=otp_type, is_used=False
        ).update(is_used=True)

        # Create fresh OTP
        new_otp = OTPVerification.objects.create(user=user, otp_type=otp_type)

        if otp_type == 'email':
            send_email_otp(user, new_otp)
        elif otp_type == 'phone':
            send_phone_otp(user, new_otp)

        return Response({'message': f'New OTP sent to your {otp_type}.'})


class LoginView(generics.GenericAPIView):
    """
    POST /api/auth/login/
    Returns JWT pair only if user is fully verified and not blocked.

    Request:
    { "email": "user@example.com", "password": "SecurePass123!" }

    Response 200:
    {
        "access": "eyJ...",
        "refresh": "eyJ...",
        "user": { "id": 1, "email": "...", "full_name": "...", ... }
    }
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Use normalize_email to match registration (only lowercases domain part)
        email = User.objects.normalize_email(serializer.validated_data['email'])
        password = serializer.validated_data['password']

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.check_password(password):
            return Response(
                {'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED
            )

        if user.is_blocked:
            return Response(
                {'error': 'Your account has been blocked. Contact support.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not user.is_email_verified:
            return Response(
                {'error': 'Please verify your email address first.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not user.is_phone_verified:
            return Response(
                {'error': 'Please verify your phone number first.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        user_data = UserSerializer(user, context={'request': request}).data

        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': user_data,
        })


class LogoutView(generics.GenericAPIView):
    """
    POST /api/auth/logout/
    Blacklists the refresh token (requires rest_framework_simplejwt.token_blacklist).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Logged out successfully.'})
        except Exception:
            return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    GET/PATCH /api/auth/profile/
    Returns current user's profile or updates it.
    PATCH supports profile_picture upload (multipart/form-data).
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return UpdateProfileSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


class DriverProfileView(generics.RetrieveUpdateAPIView):
    """
    GET/POST/PATCH /api/auth/driver-profile/
    Creates or updates driver profile (car details + preferences).
    """
    serializer_class = DriverProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        try:
            return DriverProfile.objects.get(user=self.request.user)
        except DriverProfile.DoesNotExist:
            if self.request.method == 'GET':
                from rest_framework.exceptions import NotFound
                raise NotFound('Driver profile not found. Send a PATCH with car details to create one.')
            # For PATCH/PUT — create a new profile
            return DriverProfile(user=self.request.user)

    def update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().update(request, *args, **kwargs)


class ForgotPasswordView(generics.GenericAPIView):
    """
    POST /api/auth/forgot-password/
    Sends password reset link to email.
    """
    serializer_class = ForgotPasswordSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            # Return success even for unknown emails (security — don't enumerate)
            return Response({'message': 'If that email exists, a reset link has been sent.'})

        reset_token = PasswordResetToken.objects.create(user=user)
        reset_url = f"{settings.FRONTEND_URL}/reset-password?token={reset_token.token}"

        send_mail(
            subject='CarpoolApp — Password Reset',
            message=(
                f'Hi {user.full_name},\n\n'
                f'Click the link below to reset your password:\n{reset_url}\n\n'
                f'This link expires in 1 hour. If you did not request this, ignore this email.'
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        )
        return Response({'message': 'If that email exists, a reset link has been sent.'})


class ResetPasswordView(generics.GenericAPIView):
    """
    POST /api/auth/reset-password/
    Validates token and sets new password.
    """
    serializer_class = ResetPasswordSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token_str = serializer.validated_data['token']
        new_password = serializer.validated_data['password']

        try:
            reset_token = PasswordResetToken.objects.get(token=token_str)
        except PasswordResetToken.DoesNotExist:
            return Response({'error': 'Invalid token.'}, status=400)

        if not reset_token.is_valid():
            return Response({'error': 'Token expired or already used.'}, status=400)

        with transaction.atomic():
            user = reset_token.user
            user.set_password(new_password)
            user.save()
            reset_token.is_used = True
            reset_token.save()

        return Response({'message': 'Password reset successfully. Please login.'})


class ChangePasswordView(generics.GenericAPIView):
    """PUT /api/auth/change-password/ — change password while logged in."""
    serializer_class = ChangePasswordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user

        if not user.check_password(serializer.validated_data['old_password']):
            return Response({'error': 'Current password is incorrect.'}, status=400)

        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'message': 'Password changed successfully.'})


# ─── Admin API Views ──────────────────────────────────────────────────────────

class AdminUserListView(generics.ListAPIView):
    """GET /api/admin/users/ — list all users (admin only)."""
    serializer_class = AdminUserSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = User.objects.all().order_by('-date_joined')


class AdminBlockUserView(generics.GenericAPIView):
    """POST /api/admin/users/<pk>/block/ — block a user."""
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=404)
        user.is_blocked = True
        user.save(update_fields=['is_blocked'])
        return Response({'message': f'{user.full_name} has been blocked.'})


class AdminUnblockUserView(generics.GenericAPIView):
    """POST /api/admin/users/<pk>/unblock/ — unblock a user."""
    permission_classes = [permissions.IsAdminUser]

    def post(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found.'}, status=404)
        user.is_blocked = False
        user.save(update_fields=['is_blocked'])
        return Response({'message': f'{user.full_name} has been unblocked.'})
