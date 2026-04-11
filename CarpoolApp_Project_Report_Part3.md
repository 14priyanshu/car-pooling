# CHAPTER 3: SOFTWARE DESIGN

## 3.1 System Architecture

CarpoolApp follows a **three-tier client-server architecture** with an additional real-time layer for WebSocket communication. The design ensures clean separation of concerns, horizontal scalability, and maintainability.

### 3.1.1 Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                     PRESENTATION TIER                         │
│                                                              │
│   React.js SPA (Vite Dev Server / Nginx in Production)       │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│   │  Pages   │  │Components│  │  Redux   │  │  Axios   │   │
│   │ (JSX)    │  │ (Layout, │  │ Toolkit  │  │ Instance │   │
│   │          │  │ Navbar)  │  │ (Store)  │  │ (API)    │   │
│   └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
│                        │ HTTP/REST + WebSocket                │
└────────────────────────┼─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│                      LOGIC TIER                               │
│                                                               │
│   Django 4.2 + ASGI (Daphne Server)                          │
│                                                               │
│   ┌──────────────────┐    ┌──────────────────────────────┐   │
│   │  REST API Layer  │    │  WebSocket Layer              │   │
│   │  (DRF Views,     │    │  (Django Channels Consumer,  │   │
│   │  Serializers,    │    │   Redis Channel Layer)        │   │
│   │  Permissions)    │    └──────────────────────────────┘   │
│   └──────────────────┘                                        │
│                                                               │
│   ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐   │
│   │ accounts │ │  rides   │ │ payments │ │    chat      │   │
│   │  module  │ │  module  │ │  module  │ │   module     │   │
│   └──────────┘ └──────────┘ └──────────┘ └──────────────┘   │
│                                                               │
│   External Services:                                          │
│   ┌──────────┐  ┌──────────┐  ┌──────────────────────────┐  │
│   │  Stripe  │  │  Twilio  │  │  Django SMTP (Email)      │  │
│   │  SDK     │  │  SDK     │  │  (OTP / Password Reset)   │  │
│   └──────────┘  └──────────┘  └──────────────────────────┘  │
└────────────────────────┬─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│                       DATA TIER                               │
│                                                               │
│   ┌───────────────────────────┐  ┌─────────────────────────┐ │
│   │  SQLite (Dev) /           │  │  Redis                  │ │
│   │  PostgreSQL (Production)  │  │  (Channel Layer Cache)  │ │
│   │  Django ORM               │  │                         │ │
│   └───────────────────────────┘  └─────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### 3.1.2 Frontend Architecture

The React.js frontend is structured as follows:

- **`main.jsx`** — Application entry point; mounts React app with Redux Provider.
- **`App.jsx`** — Root component defining all routes using React Router v6; includes `ProtectedRoute` and `AdminRoute` for access control.
- **`features/`** — Redux Toolkit slices: `authSlice` (JWT tokens, user profile), `ridesSlice` (ride listings, search), `bookingsSlice` (booking data).
- **`api/axiosInstance.js`** — Pre-configured Axios instance with JWT Authorization header injection and auto-refresh interceptors.
- **`pages/`** — One React component per page: Home, Login, Register, VerifyOTP, ForgotPassword, ResetPassword, Dashboard, Profile, PostRide, SearchRides, RideDetail, MyBookings, Payment, Chat, AdminPanel.
- **`components/`** — Shared UI components: `Layout` (header + footer + `<Outlet />`), `Navbar`, route guards.
- **`routes/`** — `ProtectedRoute` (redirects unauthenticated users to login) and `AdminRoute` (restricts admin-only pages).

### 3.1.3 Backend Application Modules

| Module     | Django App  | Responsibility                                                |
| ---------- | ----------- | ------------------------------------------------------------- |
| `accounts` | `accounts/` | User model, driver profile, OTP, JWT auth, profile management |
| `rides`    | `rides/`    | Ride CRUD, seat booking, review submission, ride search       |
| `payments` | `payments/` | Stripe payment intent creation & confirmation                 |
| `chat`     | `chat/`     | WebSocket consumers, message persistence via Django Channels  |
| `carpool`  | `carpool/`  | Django project settings, URL routing, ASGI config             |

---

## 3.2 Data Flow Diagram (DFD)

### 3.2.1 Level-0 DFD — Context Diagram

The Level-0 DFD (Context Diagram) represents the entire CarpoolApp system as a single process that interacts with external entities.

**External Entities:**

1. **User (Passenger/Driver)** — Provides registration data, search queries, booking requests, payment information, and chat messages. Receives search results, booking confirmations, payment receipts, OTP codes, and real-time chat messages.
2. **Administrator** — Provides user management and moderation commands. Receives platform data and analytics.
3. **Stripe Payment Gateway** — Receives payment intent creation requests. Returns client secrets and payment status updates.
4. **Twilio SMS Service** — Receives OTP dispatch requests. Delivers SMS to user phone numbers.
5. **Email SMTP Server** — Receives OTP and password reset email dispatch requests. Delivers emails to user inboxes.

**Data Flows (Level-0):**

```
User ──── [Registration/Login, Ride Search, Booking Request, Payment, Chat] ────► CarpoolApp System
CarpoolApp ──── [JWT Tokens, Ride Listings, Booking Confirmation, Chat Messages] ────► User

CarpoolApp ──── [Payment Intent, Amount] ────► Stripe
Stripe ──── [Client Secret, Payment Status] ────► CarpoolApp

CarpoolApp ──── [OTP, Phone Number] ────► Twilio
CarpoolApp ──── [OTP Email, Reset Link] ────► SMTP Server

Admin ──── [Moderation Commands] ────► CarpoolApp
CarpoolApp ──── [Platform Reports] ────► Admin
```

### 3.2.2 Level-1 DFD — Core Processes

The Level-1 DFD breaks the system into five major sub-processes:

**Process 1.0 — User Authentication & Management**

- Input: Registration data (email, password, phone, name), OTP codes, login credentials
- Processing: Hash password → Create user → Generate OTP → Send via email/SMS → Verify OTP → Issue JWT
- Output: JWT access token, refresh token, user profile data
- Data Stores: Users (D1), OTP Verifications (D2), Password Reset Tokens (D3)

**Process 2.0 — Ride Management**

- Input: Ride creation data (route, time, seats, price, preferences), search filters
- Processing: Create ride → Apply filters → Paginate results → Return ride details
- Output: Ride list, ride detail, driver profile info
- Data Stores: Rides (D4), Driver Profiles (D5)

**Process 3.0 — Booking & Seat Management**

- Input: Booking request (ride ID, seat count), cancellation request
- Processing: Lock ride row → Check seat availability → Deduct seats atomically → Create booking → Set expiry
- Output: Booking ID, booking status, updated seat count
- Data Stores: Bookings (D6), Rides (D4)

**Process 4.0 — Payment Processing**

- Input: Booking ID, payment confirmation
- Processing: Create Stripe Payment Intent → Return client secret → Frontend confirms payment → Update booking status
- Output: Payment record, confirmed booking, Stripe Intent ID
- Data Stores: Payments (D7), Bookings (D6)

**Process 5.0 — Real-Time Chat**

- Input: WebSocket connection request (with JWT), chat message
- Processing: Authenticate token → Verify ride membership → Join channel group → Broadcast message → Persist to DB
- Output: Real-time messages to all group members, persisted message history
- Data Stores: Chat Messages (D8)

---

## 3.3 Activity Diagram — Ride Booking Flow

The following describes the step-by-step activity flow for a passenger booking a ride:

```
[Start]
   │
   ▼
Passenger opens Search Rides page
   │
   ▼
Enters Source City, Destination City, and Date → Submits search
   │
   ▼
System fetches rides from API (GET /api/rides/?from_city=X&to_city=Y&date=Z)
   │
   ▼
System displays list of matching rides
   │
   ▼
Passenger selects a ride → Views ride detail page
   │
   ▼
[Is user authenticated?]
   ├── No → Redirected to Login Page → User Logs In → Returns to Ride Detail
   └── Yes ▼
Passenger selects number of seats → Clicks "Book Ride"
   │
   ▼
System sends POST /api/rides/bookings/ with ride ID and seat count
   │
   ▼
Backend acquires row-level lock on Ride (select_for_update)
   │
   ▼
[Are sufficient seats available?]
   ├── No → Returns 400 Error → Displays "Not enough seats" message → [End]
   └── Yes ▼
Deducts seats atomically (F expression update)
Creates Booking record with status = "pending" and expiry = now + 15 min
   │
   ▼
Redirects passenger to Payment Page (/payment/:bookingId)
   │
   ▼
Backend creates Stripe Payment Intent → Returns client secret to frontend
   │
   ▼
Frontend renders Stripe Card Element for passenger to enter card details
   │
   ▼
[Payment successful?]
   ├── No → Shows payment error → Passenger may retry → [Expiry countdown runs]
   └── Yes ▼
Backend receives confirmation → Updates booking status = "confirmed"
Updates Payment record status = "succeeded"
   │
   ▼
Passenger redirected to My Bookings page → Booking visible as "Confirmed"
   │
   ▼
[End]
```

**Booking Expiry Path:**
If the booking reaches its `expires_at` timestamp without payment, a scheduled management command / background task marks the booking as "expired" and restores the reserved seats to the ride.

---

## 3.4 Sequence Diagrams

### 3.4.1 Sequence Diagram — User Registration and OTP Verification Flow

```
Frontend          Backend (Django)         Email SMTP        Twilio SMS        Database
   │                    │                      │                  │               │
   │─ POST /register ──►│                      │                  │               │
   │   {email,pass,     │                      │                  │               │
   │    phone,name}     │                      │                  │               │
   │                    │─── Validate Input ──►│                  │               │
   │                    │─── Hash Password ────────────────────────────────────► │
   │                    │─── Create User ────────────────────────────────────── ►│
   │                    │─── Create OTPVerif.(email) ───────────────────────── ►│
   │                    │─── Create OTPVerif.(phone) ───────────────────────── ►│
   │                    │─── Send Email OTP ──►│                  │               │
   │                    │─── Send SMS OTP ─────────────────────►  │               │
   │◄─ 201 {message} ──│                      │                  │               │
   │                    │                      │                  │               │
   │ [User receives OTP]│                      │                  │               │
   │                    │                      │                  │               │
   │─ POST /verify-otp ►│                                                        │
   │  {email, type,     │─── select_for_update() on OTP ──────────────────────► │
   │   code}            │◄── Returns OTP record ─────────────────────────────── │
   │                    │─── Check: code match + not expired + not used          │
   │                    │        └── Mark OTP as used ──────────────────────── ►│
   │                    │        └── Set user.is_email_verified = True ──────── ►│
   │◄─ 200 {verified} ─│                                                        │
   │                    │                                                        │
   │─ POST /verify-otp ►│  [Repeat for phone OTP]                               │
   │  {phone, type,     │─── Mark user.is_phone_verified = True ──────────────► │
   │   code}            │                                                        │
   │◄─ 200 {verified} ─│                                                        │
   │                    │                                                        │
   │─ POST /login ──── ►│                                                        │
   │  {email, password} │─── Validate credentials ──────────────────────────── ►│
   │                    │─── Check is_verified (email+phone) ─────────────────► │
   │                    │─── Generate JWT access + refresh tokens                │
   │◄─ 200 {access,     │                                                        │
   │        refresh,    │                                                        │
   │        user{}}  ──│                                                        │
```

### 3.4.2 Sequence Diagram — Ride Booking and Payment Flow

```
Frontend          Backend API           Database          Stripe Gateway
   │                  │                    │                    │
   │─ POST /bookings ►│                    │                    │
   │  {ride_id,       │                    │                    │
   │   seats_booked}  │                    │                    │
   │                  │─ BEGIN TRANSACTION ►│                   │
   │                  │─ SELECT ride       │                    │
   │                  │  FOR UPDATE ──────►│                    │
   │                  │◄── Locked row ─── │                    │
   │                  │─ Check seats ─────►│                    │
   │                  │─ UPDATE seats -= N ►│                   │
   │                  │─ INSERT Booking ───►│                   │
   │                  │─ COMMIT ───────────►│                   │
   │◄─ 201 {booking} ─│                   │                    │
   │                  │                    │                    │
   │─ POST /payments/ ►│                   │                    │
   │  {booking_id}    │─── stripe.create_payment_intent() ────►│
   │                  │◄── {client_secret} ────────────────── ─│
   │                  │─── INSERT Payment record ──────────── ►│
   │◄─ {client_secret}│                   │                    │
   │                  │                    │                    │
   │ [Stripe.js confirms payment on client]                     │
   │                  │                    │                    │
   │─ POST /payments/ ►│                   │                    │
   │  confirm/        │─── Verify intent ID with Stripe ──────►│
   │  {intent_id}     │◄── {status:succeeded} ──────────────── │
   │                  │─── UPDATE Booking status=confirmed ───►│
   │                  │─── UPDATE Payment status=succeeded ───►│
   │◄─ 200 {confirmed}│                   │                    │
```

### 3.4.3 Sequence Diagram — Real-Time Chat (WebSocket)

```
Frontend (Browser)          Django Channels (ASGI)          Redis               Database
       │                           │                           │                   │
       │─ WS Connect ws://         │                           │                   │
       │  /ws/chat/{ride_id}/      │                           │                   │
       │  ?token=<JWT> ───────────►│                           │                   │
       │                           │─ Decode JWT token         │                   │
       │                           │─ Verify user is           │                   │
       │                           │  driver or confirmed      │                   │
       │                           │  passenger of ride ──────►│ (DB check)        │
       │◄─ Connection Accepted ────│                           │                   │
       │                           │─ Add to channel group     │                   │
       │                           │  "ride_{ride_id}" ───────►│                   │
       │                           │                           │                   │
       │─ Send {type:"message",    │                           │                   │
       │        content:"Hello"}──►│                           │                   │
       │                           │─ Persist Message ─────────────────────────── ►│
       │                           │─ group_send to            │                   │
       │                           │  "ride_{ride_id}" ───────►│                   │
       │                           │                           │─ Fan-out to all   │
       │                           │◄──────────────────────────│  consumers        │
       │◄─ {type:"chat_message",   │                           │                   │
       │    sender, content,       │                           │                   │
       │    timestamp} ───────────│                           │                   │
   [All other connected users also receive the message simultaneously]
```

---

---

# CHAPTER 4: DATABASE DESIGN

## 4.1 Database Overview

CarpoolApp uses a **relational database management system (RDBMS)** to store all persistent application data. The Django ORM (Object-Relational Mapping) provides an abstraction layer that allows the same codebase to run on both **SQLite** (for development and testing) and **PostgreSQL** (for production deployment).

The database is designed according to **Third Normal Form (3NF)** to eliminate data redundancy and ensure data integrity. All relationships between entities are enforced at both the application level (Django model constraints) and the database level (CHECK constraints, foreign keys, unique constraints).

### 4.1.1 Database Configuration

- **Development:** SQLite 3 (file-based, zero-config, stored as `db.sqlite3`)
- **Production:** PostgreSQL 15 (via `psycopg2-binary` driver)
- **Cache / Channel Layer:** Redis 7 (for Django Channels real-time messaging)

### 4.1.2 Key Design Decisions

1. **Custom User Model:** The default Django `User` model was replaced with a custom `User` model using `email` as the primary identifier (instead of `username`). This is critical for a platform where users register with their email address.

2. **Separate Driver Profile:** Driver-specific data (vehicle details, preferences) is stored in a separate `DriverProfile` table with a one-to-one relationship to `User`. This keeps the `User` table lean and allows the platform to independently manage driver privileges.

3. **Atomic Seat Management:** The `Rides` table uses database-level CHECK constraints to enforce `0 ≤ available_seats ≤ total_seats` at all times, backed by application-level row locking during booking operations.

4. **OTP as a Table:** OTP codes are stored in the database (rather than Redis) to provide auditability, support multi-device scenarios, and leverage Django's ORM for straightforward management.

5. **Payment Intent Linkage:** The `Payments` table has a one-to-one relationship with `Bookings`, ensuring each booking has exactly one payment record, with the Stripe Payment Intent ID stored for reconciliation.

---

## 4.2 Entity-Relationship (ER) Diagram

### 4.2.1 Entities and Attributes

**1. User**

- `user_id` (PK), `email` (Unique), `full_name`, `phone` (Unique), `password_hash`, `profile_picture`, `is_active`, `is_staff`, `is_blocked`, `is_email_verified`, `is_phone_verified`, `rating`, `total_rides`, `date_joined`, `last_login`

**2. DriverProfile**

- `driver_id` (PK), `user_id` (FK→User, 1:1), `car_model`, `car_number` (Unique), `car_color`, `car_image`, `preferences` (JSON), `is_active_driver`, `created_at`, `updated_at`

**3. OTPVerification**

- `otp_id` (PK), `user_id` (FK→User), `otp_type` (email/phone/password_reset), `code`, `expiry`, `is_used`, `created_at`

**4. PasswordResetToken**

- `token_id` (PK), `user_id` (FK→User), `token` (Unique), `expiry`, `is_used`, `created_at`

**5. Ride**

- `ride_id` (PK), `driver_id` (FK→User), `from_city`, `to_city`, `from_address`, `to_address`, `from_lat`, `from_lng`, `to_lat`, `to_lng`, `departure_date`, `departure_time`, `estimated_arrival_time`, `total_seats`, `available_seats`, `price_per_seat`, `preferences` (JSON), `description`, `max_back_seat`, `instant_booking`, `status`, `created_at`, `updated_at`

**6. Booking**

- `booking_id` (PK), `ride_id` (FK→Ride), `passenger_id` (FK→User), `seats_booked`, `total_price`, `status`, `expires_at`, `created_at`, `updated_at`

**7. Payment**

- `payment_id` (PK), `booking_id` (FK→Booking, 1:1), `amount`, `currency`, `status`, `stripe_payment_intent_id`, `stripe_client_secret`, `created_at`, `updated_at`

**8. Message (Chat)**

- `message_id` (PK), `ride_id` (FK→Ride), `sender_id` (FK→User), `content`, `timestamp`, `is_read`

**9. Review**

- `review_id` (PK), `reviewer_id` (FK→User), `reviewed_id` (FK→User), `booking_id` (FK→Booking, 1:1), `rating`, `comment`, `created_at`

### 4.2.2 Relationships

```
User ─────────────── 1:1 ─────────────── DriverProfile
User ─────────────── 1:N ─────────────── OTPVerification
User ─────────────── 1:N ─────────────── PasswordResetToken
User ─────────────── 1:N ─────────────── Ride (as Driver)
User ─────────────── 1:N ─────────────── Booking (as Passenger)
User ─────────────── 1:N ─────────────── Message (as Sender)
User ─────────────── 1:N ─────────────── Review (as Reviewer)
User ─────────────── 1:N ─────────────── Review (as Reviewed)
Ride ─────────────── 1:N ─────────────── Booking
Ride ─────────────── 1:N ─────────────── Message
Booking ──────────── 1:1 ─────────────── Payment
Booking ──────────── 1:1 ─────────────── Review
```

---

## 4.3 Table Descriptions

### Table 4.1 — Users (`users`)

| Column            | Data Type    | Constraints               | Description                |
| ----------------- | ------------ | ------------------------- | -------------------------- |
| id                | INTEGER      | PK, Auto-increment        | Unique user identifier     |
| email             | VARCHAR(254) | UNIQUE, NOT NULL, Indexed | Primary login identifier   |
| full_name         | VARCHAR(150) | NOT NULL                  | User's full name           |
| phone             | VARCHAR(20)  | UNIQUE, NOT NULL, Indexed | Mobile number              |
| password          | VARCHAR(128) | NOT NULL                  | PBKDF2 hashed password     |
| profile_picture   | VARCHAR(255) | NULL                      | Path to uploaded image     |
| is_active         | BOOLEAN      | DEFAULT TRUE              | Account active flag        |
| is_staff          | BOOLEAN      | DEFAULT FALSE             | Django admin access flag   |
| is_blocked        | BOOLEAN      | DEFAULT FALSE             | Platform block flag        |
| is_email_verified | BOOLEAN      | DEFAULT FALSE             | Email OTP confirmed        |
| is_phone_verified | BOOLEAN      | DEFAULT FALSE             | Phone OTP confirmed        |
| rating            | DECIMAL(3,2) | DEFAULT 5.00              | Aggregate star rating      |
| total_rides       | INTEGER      | DEFAULT 0                 | Lifetime ride count        |
| date_joined       | DATETIME     | DEFAULT now()             | Account creation timestamp |
| last_login        | DATETIME     | NULL                      | Last successful login      |

---

### Table 4.2 — Driver Profiles (`driver_profiles`)

| Column           | Data Type    | Constraints            | Description              |
| ---------------- | ------------ | ---------------------- | ------------------------ |
| id               | INTEGER      | PK                     | Unique driver profile ID |
| user_id          | INTEGER      | FK → users(id), UNIQUE | One-to-one with User     |
| car_model        | VARCHAR(100) | NOT NULL               | Vehicle make and model   |
| car_number       | VARCHAR(20)  | UNIQUE, NOT NULL       | Registration number      |
| car_color        | VARCHAR(50)  | BLANK                  | Colour of vehicle        |
| car_image        | VARCHAR(255) | NULL                   | Path to car photo        |
| preferences      | JSON         | DEFAULT []             | List of ride preferences |
| is_active_driver | BOOLEAN      | DEFAULT TRUE           | Driver listing active    |
| created_at       | DATETIME     | AUTO                   | Profile creation time    |
| updated_at       | DATETIME     | AUTO                   | Last modification time   |

---

### Table 4.3 — OTP Verifications (`otp_verifications`)

| Column     | Data Type   | Constraints    | Description                    |
| ---------- | ----------- | -------------- | ------------------------------ |
| id         | INTEGER     | PK             | OTP record identifier          |
| user_id    | INTEGER     | FK → users(id) | Owner of the OTP               |
| otp_type   | VARCHAR(20) | NOT NULL       | email / phone / password_reset |
| code       | VARCHAR(6)  | NOT NULL       | 6-digit cryptographic OTP      |
| expiry     | DATETIME    | NOT NULL       | Validity deadline (now+5 min)  |
| is_used    | BOOLEAN     | DEFAULT FALSE  | Whether OTP is consumed        |
| created_at | DATETIME    | AUTO           | Generation timestamp           |

_Composite index on (user_id, otp_type) for fast lookup._

---

### Table 4.4 — Rides (`rides`)

| Column                 | Data Type    | Constraints               | Description                     |
| ---------------------- | ------------ | ------------------------- | ------------------------------- |
| id                     | INTEGER      | PK                        | Ride identifier                 |
| driver_id              | INTEGER      | FK → users(id)            | Posting driver                  |
| from_city              | VARCHAR(100) | NOT NULL, Indexed         | Origin city                     |
| to_city                | VARCHAR(100) | NOT NULL, Indexed         | Destination city                |
| from_address           | VARCHAR(255) | BLANK                     | Pickup address detail           |
| to_address             | VARCHAR(255) | BLANK                     | Drop address detail             |
| from_lat               | DECIMAL(9,6) | NULL                      | Pickup latitude                 |
| from_lng               | DECIMAL(9,6) | NULL                      | Pickup longitude                |
| to_lat                 | DECIMAL(9,6) | NULL                      | Drop latitude                   |
| to_lng                 | DECIMAL(9,6) | NULL                      | Drop longitude                  |
| departure_date         | DATE         | NOT NULL, Indexed         | Date of journey                 |
| departure_time         | TIME         | NOT NULL                  | Departure time                  |
| estimated_arrival_time | TIME         | NULL                      | Estimated arrival               |
| total_seats            | SMALLINT     | 1–8, NOT NULL             | Total capacity                  |
| available_seats        | SMALLINT     | CHECK ≥ 0, ≤ total_seats  | Current availability            |
| price_per_seat         | DECIMAL(8,2) | ≥ 0, NOT NULL             | Cost per passenger seat         |
| preferences            | JSON         | DEFAULT []                | Ride comfort options            |
| description            | TEXT         | BLANK                     | Additional notes                |
| max_back_seat          | SMALLINT     | 1–3, DEFAULT 2            | Back row limit                  |
| instant_booking        | BOOLEAN      | DEFAULT TRUE              | Auto vs. manual approval        |
| status                 | VARCHAR(20)  | Indexed, DEFAULT 'active' | active/full/cancelled/completed |
| created_at             | DATETIME     | AUTO                      | Ride post time                  |
| updated_at             | DATETIME     | AUTO                      | Last update time                |

_Composite indexes: (from_city, to_city, departure_date), (status, departure_date)_

---

### Table 4.5 — Bookings (`bookings`)

| Column       | Data Type     | Constraints                | Description                                   |
| ------------ | ------------- | -------------------------- | --------------------------------------------- |
| id           | INTEGER       | PK                         | Booking identifier                            |
| ride_id      | INTEGER       | FK → rides(id)             | Associated ride                               |
| passenger_id | INTEGER       | FK → users(id)             | Booking passenger                             |
| seats_booked | SMALLINT      | 1–4, NOT NULL              | Seats reserved                                |
| total_price  | DECIMAL(10,2) | NOT NULL                   | seats_booked × price_per_seat                 |
| status       | VARCHAR(20)   | Indexed, DEFAULT 'pending' | pending/confirmed/cancelled/completed/expired |
| expires_at   | DATETIME      | NULL                       | Pending payment deadline                      |
| created_at   | DATETIME      | AUTO                       | Booking creation time                         |
| updated_at   | DATETIME      | AUTO                       | Last status update time                       |

---

### Table 4.6 — Payments (`payments`)

| Column                   | Data Type     | Constraints               | Description                       |
| ------------------------ | ------------- | ------------------------- | --------------------------------- |
| id                       | INTEGER       | PK                        | Payment record ID                 |
| booking_id               | INTEGER       | FK → bookings(id), UNIQUE | One-to-one with Booking           |
| amount                   | DECIMAL(10,2) | NOT NULL                  | Charged amount                    |
| currency                 | VARCHAR(3)    | DEFAULT 'INR'             | ISO 4217 currency code            |
| status                   | VARCHAR(20)   | DEFAULT 'pending'         | pending/succeeded/failed/refunded |
| stripe_payment_intent_id | VARCHAR(100)  | BLANK                     | Stripe PI identifier              |
| stripe_client_secret     | VARCHAR(200)  | BLANK                     | Client secret for frontend        |
| created_at               | DATETIME      | AUTO                      | Payment initiation time           |
| updated_at               | DATETIME      | AUTO                      | Last status update time           |

---

### Table 4.7 — Chat Messages (`chat_messages`)

| Column    | Data Type | Constraints    | Description                        |
| --------- | --------- | -------------- | ---------------------------------- |
| id        | INTEGER   | PK             | Message identifier                 |
| ride_id   | INTEGER   | FK → rides(id) | Ride group this message belongs to |
| sender_id | INTEGER   | FK → users(id) | Message author                     |
| content   | TEXT      | NOT NULL       | Message body                       |
| timestamp | DATETIME  | AUTO (Indexed) | Message send time                  |
| is_read   | BOOLEAN   | DEFAULT FALSE  | Read receipt flag                  |

---

### Table 4.8 — Reviews (`reviews`)

| Column      | Data Type | Constraints               | Description               |
| ----------- | --------- | ------------------------- | ------------------------- |
| id          | INTEGER   | PK                        | Review identifier         |
| reviewer_id | INTEGER   | FK → users(id)            | User giving the review    |
| reviewed_id | INTEGER   | FK → users(id)            | User receiving the review |
| booking_id  | INTEGER   | FK → bookings(id), UNIQUE | One review per booking    |
| rating      | SMALLINT  | 1–5, NOT NULL             | Star rating               |
| comment     | TEXT      | BLANK                     | Optional text feedback    |
| created_at  | DATETIME  | AUTO                      | Review submission time    |
