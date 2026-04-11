"""
Seed script — populates the database with realistic dummy data.
Run:  python seed_data.py
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'carpool.settings')

# Minimal Django setup (avoids Daphne/Channels import issues)
from django.conf import settings
if not settings.configured:
    django.setup()
else:
    django.setup()

from django.utils import timezone
from datetime import timedelta, date, time
from decimal import Decimal

from accounts.models import User, DriverProfile
from rides.models import Ride, Booking, Review
from payments.models import Payment
from chat.models import Message

print("=" * 60)
print("  CommuteX — Database Seed Script")
print("=" * 60)

# ── 1. Create Users ──────────────────────────────────────────
print("\n[1/6] Creating users...")

users_data = [
    {
        "email": "rahul.sharma@example.com",
        "full_name": "Rahul Sharma",
        "phone": "+919876543210",
        "password": "Test@1234",
        "is_email_verified": True,
        "is_phone_verified": True,
        "rating": Decimal("4.80"),
        "total_rides": 12,
    },
    {
        "email": "priya.patel@example.com",
        "full_name": "Priya Patel",
        "phone": "+919876543211",
        "password": "Test@1234",
        "is_email_verified": True,
        "is_phone_verified": True,
        "rating": Decimal("4.60"),
        "total_rides": 8,
    },
    {
        "email": "arjun.mehta@example.com",
        "full_name": "Arjun Mehta",
        "phone": "+919876543212",
        "password": "Test@1234",
        "is_email_verified": True,
        "is_phone_verified": True,
        "rating": Decimal("4.90"),
        "total_rides": 20,
    },
    {
        "email": "sneha.reddy@example.com",
        "full_name": "Sneha Reddy",
        "phone": "+919876543213",
        "password": "Test@1234",
        "is_email_verified": True,
        "is_phone_verified": True,
        "rating": Decimal("4.70"),
        "total_rides": 5,
    },
    {
        "email": "vikram.singh@example.com",
        "full_name": "Vikram Singh",
        "phone": "+919876543214",
        "password": "Test@1234",
        "is_email_verified": True,
        "is_phone_verified": True,
        "rating": Decimal("4.50"),
        "total_rides": 15,
    },
    {
        "email": "ananya.gupta@example.com",
        "full_name": "Ananya Gupta",
        "phone": "+919876543215",
        "password": "Test@1234",
        "is_email_verified": True,
        "is_phone_verified": True,
        "rating": Decimal("5.00"),
        "total_rides": 3,
    },
]

created_users = []
for u in users_data:
    pwd = u.pop("password")
    try:
        user = User.objects.get(email=u["email"])
        created = False
    except User.DoesNotExist:
        try:
            user = User.objects.get(phone=u["phone"])
            created = False
        except User.DoesNotExist:
            user = User(**u)
            user.set_password(pwd)
            user.save()
            created = True
    if created:
        print(f"   ✅ Created user: {user.full_name} ({user.email})")
    else:
        print(f"   ⏩ Exists: {user.full_name} ({user.email})")
    created_users.append(user)

rahul, priya, arjun, sneha, vikram, ananya = created_users

# ── 2. Create Driver Profiles ────────────────────────────────
print("\n[2/6] Creating driver profiles...")

drivers_data = [
    {
        "user": rahul,
        "car_model": "Maruti Suzuki Swift",
        "car_number": "DL-01-AB-1234",
        "car_color": "White",
        "preferences": ["ac", "music"],
    },
    {
        "user": arjun,
        "car_model": "Honda City",
        "car_number": "MH-12-CD-5678",
        "car_color": "Silver",
        "preferences": ["ac", "music", "luggage"],
    },
    {
        "user": vikram,
        "car_model": "Hyundai Creta",
        "car_number": "UP-16-EF-9012",
        "car_color": "Black",
        "preferences": ["ac", "luggage"],
    },
    {
        "user": sneha,
        "car_model": "Toyota Innova",
        "car_number": "KA-05-GH-3456",
        "car_color": "Grey",
        "preferences": ["ac", "music", "pets"],
    },
]

created_drivers = []
for d in drivers_data:
    dp, created = DriverProfile.objects.get_or_create(
        user=d["user"],
        defaults={
            "car_model": d["car_model"],
            "car_number": d["car_number"],
            "car_color": d["car_color"],
            "preferences": d["preferences"],
        }
    )
    label = "✅ Created" if created else "⏩ Exists"
    print(f"   {label} driver: {dp.user.full_name} — {dp.car_model}")
    created_drivers.append(dp)

# ── 3. Create Rides ──────────────────────────────────────────
print("\n[3/6] Creating rides...")

today = date.today()

rides_data = [
    {
        "driver": rahul,
        "from_city": "Delhi",
        "to_city": "Agra",
        "from_address": "Connaught Place, New Delhi",
        "to_address": "Taj Mahal, Agra",
        "departure_date": today + timedelta(days=2),
        "departure_time": time(7, 0),
        "estimated_arrival_time": time(10, 30),
        "total_seats": 3,
        "available_seats": 3,
        "price_per_seat": Decimal("350.00"),
        "preferences": ["ac", "music"],
        "description": "Comfortable morning ride to Agra. Will stop once for breakfast near Mathura.",
        "status": "active",
    },
    {
        "driver": arjun,
        "from_city": "Mumbai",
        "to_city": "Pune",
        "from_address": "Andheri East, Mumbai",
        "to_address": "Hinjawadi IT Park, Pune",
        "departure_date": today + timedelta(days=1),
        "departure_time": time(6, 30),
        "estimated_arrival_time": time(9, 30),
        "total_seats": 3,
        "available_seats": 1,
        "price_per_seat": Decimal("400.00"),
        "preferences": ["ac", "music", "luggage"],
        "description": "Daily commute to Pune via Expressway. AC Honda City. Silent or music — your choice.",
        "status": "active",
    },
    {
        "driver": vikram,
        "from_city": "Noida",
        "to_city": "Lucknow",
        "from_address": "Sector 62, Noida",
        "to_address": "Hazratganj, Lucknow",
        "departure_date": today + timedelta(days=3),
        "departure_time": time(5, 0),
        "estimated_arrival_time": time(11, 0),
        "total_seats": 4,
        "available_seats": 4,
        "price_per_seat": Decimal("500.00"),
        "preferences": ["ac", "luggage"],
        "description": "Weekend trip to Lucknow. Spacious Creta with boot space for luggage.",
        "status": "active",
    },
    {
        "driver": sneha,
        "from_city": "Bangalore",
        "to_city": "Mysore",
        "from_address": "Koramangala, Bangalore",
        "to_address": "Mysore Palace, Mysore",
        "departure_date": today + timedelta(days=2),
        "departure_time": time(8, 0),
        "estimated_arrival_time": time(11, 30),
        "total_seats": 6,
        "available_seats": 5,
        "price_per_seat": Decimal("250.00"),
        "preferences": ["ac", "music", "pets"],
        "description": "Innova ride to Mysore. Pet-friendly! Will take the scenic route via Mandya.",
        "status": "active",
    },
    {
        "driver": rahul,
        "from_city": "Delhi",
        "to_city": "Jaipur",
        "from_address": "Dwarka Sector 21, Delhi",
        "to_address": "MI Road, Jaipur",
        "departure_date": today + timedelta(days=5),
        "departure_time": time(6, 0),
        "estimated_arrival_time": time(11, 30),
        "total_seats": 3,
        "available_seats": 3,
        "price_per_seat": Decimal("450.00"),
        "preferences": ["ac", "music"],
        "description": "Weekend getaway ride to Jaipur. NH48 route, one chai stop near Neemrana.",
        "status": "active",
    },
    {
        "driver": arjun,
        "from_city": "Pune",
        "to_city": "Mumbai",
        "from_address": "Kothrud, Pune",
        "to_address": "BKC, Mumbai",
        "departure_date": today + timedelta(days=1),
        "departure_time": time(17, 0),
        "estimated_arrival_time": time(20, 30),
        "total_seats": 3,
        "available_seats": 3,
        "price_per_seat": Decimal("380.00"),
        "preferences": ["ac", "music"],
        "description": "Evening return ride from Pune to Mumbai. Smooth expressway drive.",
        "status": "active",
    },
    {
        "driver": vikram,
        "from_city": "Delhi",
        "to_city": "Chandigarh",
        "from_address": "Rajouri Garden, Delhi",
        "to_address": "Sector 17, Chandigarh",
        "departure_date": today + timedelta(days=4),
        "departure_time": time(5, 30),
        "estimated_arrival_time": time(10, 0),
        "total_seats": 4,
        "available_seats": 2,
        "price_per_seat": Decimal("550.00"),
        "preferences": ["ac", "luggage"],
        "description": "Early morning ride to Chandigarh via NH44. Creta with ample luggage space.",
        "status": "active",
    },
    {
        # A completed ride for review testing
        "driver": arjun,
        "from_city": "Mumbai",
        "to_city": "Lonavala",
        "from_address": "Dadar, Mumbai",
        "to_address": "Lonavala Market",
        "departure_date": today - timedelta(days=3),
        "departure_time": time(9, 0),
        "estimated_arrival_time": time(11, 0),
        "total_seats": 3,
        "available_seats": 0,
        "price_per_seat": Decimal("200.00"),
        "preferences": ["ac", "music"],
        "description": "Weekend trip to Lonavala.",
        "status": "completed",
    },
]

created_rides = []
for r in rides_data:
    ride, created = Ride.objects.get_or_create(
        driver=r["driver"],
        from_city=r["from_city"],
        to_city=r["to_city"],
        departure_date=r["departure_date"],
        departure_time=r["departure_time"],
        defaults={k: v for k, v in r.items() if k not in ["driver", "from_city", "to_city", "departure_date", "departure_time"]}
    )
    label = "✅ Created" if created else "⏩ Exists"
    print(f"   {label} ride: {ride.from_city} → {ride.to_city} ({ride.departure_date})")
    created_rides.append(ride)

delhi_agra, mum_pune, noida_lko, blr_mys, delhi_jpr, pune_mum, delhi_chd, mum_lon = created_rides

# ── 4. Create Bookings ──────────────────────────────────────
print("\n[4/6] Creating bookings...")

bookings_data = [
    # Priya books Mumbai→Pune (2 seats, confirmed)
    {
        "ride": mum_pune,
        "passenger": priya,
        "seats_booked": 2,
        "total_price": Decimal("800.00"),
        "status": "confirmed",
    },
    # Ananya books Bangalore→Mysore (1 seat, confirmed)
    {
        "ride": blr_mys,
        "passenger": ananya,
        "seats_booked": 1,
        "total_price": Decimal("250.00"),
        "status": "confirmed",
    },
    # Sneha books Delhi→Chandigarh (2 seats, confirmed)
    {
        "ride": delhi_chd,
        "passenger": sneha,
        "seats_booked": 2,
        "total_price": Decimal("1100.00"),
        "status": "confirmed",
    },
    # Priya booked completed Mumbai→Lonavala ride
    {
        "ride": mum_lon,
        "passenger": priya,
        "seats_booked": 2,
        "total_price": Decimal("400.00"),
        "status": "completed",
    },
    # Ananya booked completed Mumbai→Lonavala ride
    {
        "ride": mum_lon,
        "passenger": ananya,
        "seats_booked": 1,
        "total_price": Decimal("200.00"),
        "status": "completed",
    },
]

created_bookings = []
for b in bookings_data:
    booking, created = Booking.objects.get_or_create(
        ride=b["ride"],
        passenger=b["passenger"],
        defaults={
            "seats_booked": b["seats_booked"],
            "total_price": b["total_price"],
            "status": b["status"],
        }
    )
    label = "✅ Created" if created else "⏩ Exists"
    print(f"   {label} booking: {booking.passenger.full_name} → {booking.ride.from_city}→{booking.ride.to_city} ({booking.status})")
    created_bookings.append(booking)

# ── 5. Create Payments ───────────────────────────────────────
print("\n[5/6] Creating payments...")

for booking in created_bookings:
    if booking.status in ("confirmed", "completed"):
        pay, created = Payment.objects.get_or_create(
            booking=booking,
            defaults={
                "amount": booking.total_price,
                "currency": "INR",
                "status": "succeeded",
                "stripe_payment_intent_id": f"pi_mock_{booking.pk}",
                "stripe_client_secret": f"pi_mock_{booking.pk}_secret",
            }
        )
        label = "✅ Created" if created else "⏩ Exists"
        print(f"   {label} payment: ₹{pay.amount} for {booking.passenger.full_name}")

# ── 6. Create Chat Messages ─────────────────────────────────
print("\n[6/6] Creating chat messages...")

chat_data = [
    # Delhi→Agra ride (no bookings yet, but driver can send)
    (mum_pune, arjun, "Hey everyone, I'll be starting from Andheri East at 6:30 AM sharp."),
    (mum_pune, priya, "Great! I'll be at the pickup point by 6:15 AM."),
    (mum_pune, arjun, "Perfect. Do you have any luggage?"),
    (mum_pune, priya, "Just a backpack. Nothing heavy 😊"),
    (mum_pune, arjun, "Cool, see you tomorrow!"),

    (blr_mys, sneha, "Morning ride to Mysore! I'll be at Koramangala Sony Signal."),
    (blr_mys, ananya, "Hi! I'll be there. Is it okay to bring my dog?"),
    (blr_mys, sneha, "Absolutely, this ride is pet-friendly! 🐕"),

    (delhi_chd, vikram, "Starting early at 5:30 AM from Rajouri Garden."),
    (delhi_chd, sneha, "Noted. We'll be ready. Will there be a breakfast stop?"),
    (delhi_chd, vikram, "Yes, I usually stop at Murthal for parathas. About 1 hour into the drive."),
    (delhi_chd, sneha, "Perfect, looking forward to it!"),
]

for ride, sender, content in chat_data:
    msg, created = Message.objects.get_or_create(
        ride=ride,
        sender=sender,
        content=content,
    )
    label = "✅" if created else "⏩"
    print(f"   {label} [{ride.from_city}→{ride.to_city}] {sender.full_name}: {content[:50]}...")

# ── Summary ──────────────────────────────────────────────────
print("\n" + "=" * 60)
print("  ✅ SEED COMPLETE!")
print("=" * 60)
print(f"""
  Users:         {User.objects.count()}
  Driver Prof:   {DriverProfile.objects.count()}
  Rides:         {Ride.objects.count()}
  Bookings:      {Booking.objects.count()}
  Payments:      {Payment.objects.count()}
  Chat Messages: {Message.objects.count()}

  Login credentials for ALL users:
  ──────────────────────────────────
  Password: Test@1234
  Emails:
    • rahul.sharma@example.com     (driver — Delhi routes)
    • arjun.mehta@example.com      (driver — Mumbai routes)
    • vikram.singh@example.com     (driver — Noida/Delhi routes)
    • sneha.reddy@example.com      (driver — Bangalore routes)
    • priya.patel@example.com      (passenger)
    • ananya.gupta@example.com     (passenger)
""")
