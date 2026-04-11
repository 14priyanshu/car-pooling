# CHAPTER 5: TESTING

## 5.1 Test Strategy

The testing strategy for CommuteX follows a multi-level approach to ensure correctness, reliability, and security of the application at every layer.

### 5.1.1 Levels of Testing

**1. Unit Testing**
Individual functions, model methods, and serializer validations are tested in isolation. Django's built-in `TestCase` class (based on Python's `unittest`) is used for backend unit tests. Key areas tested include:

- OTPVerification model's `is_valid()` and `mark_used()` methods
- Ride model's `save()` method for auto-seat setting and auto-full detection
- Review model's rating recalculation on new review save
- Serializer validation (email format, phone uniqueness, seat count bounds)

**2. Integration Testing**
API endpoints are tested end-to-end using Django's `APIClient` from `rest_framework.test`. Test scenarios include:

- Complete user registration → OTP verification → login flow
- Ride creation → search → booking with concurrent request simulation
- Payment intent creation → status update flow
- WebSocket connection with JWT authentication

**3. System Testing / Manual Testing**
Full user workflow scenarios are manually executed in the browser using the React frontend against the live Django dev server. UI/UX correctness, error message rendering, and real-time chat behaviour are verified manually.

**4. Security Testing**

- Rate limiting is verified by sending >5 requests per minute to protected endpoints and confirming HTTP 429 responses.
- OTP replay attacks are tested by attempting to reuse an already-used OTP code.
- Unauthorised access to protected API endpoints without JWT is verified to return HTTP 401.
- Non-participants attempting to access a ride's chat room are verified to receive connection closure.

### 5.1.2 Testing Tools

| Tool                        | Purpose                                          |
| --------------------------- | ------------------------------------------------ |
| Django TestCase / APIClient | Backend unit and integration tests               |
| Postman                     | Manual API testing and request building          |
| Browser DevTools            | Frontend network debugging                       |
| Stripe CLI (Webhooks)       | Simulating Stripe payment events locally         |
| Redis CLI                   | Verifying channel group operations for WebSocket |

---

## 5.2 Test Cases

### Table 5.1 — Test Cases: Authentication Module

| TC ID      | Test Case Description                   | Input                              | Expected Output                        | Status  |
| ---------- | --------------------------------------- | ---------------------------------- | -------------------------------------- | ------- |
| TC-AUTH-01 | Register with valid data                | Valid email, phone, name, password | HTTP 201 — User created, OTP sent      | ✅ Pass |
| TC-AUTH-02 | Register with duplicate email           | Existing email address             | HTTP 400 — "Email already exists"      | ✅ Pass |
| TC-AUTH-03 | Register with duplicate phone           | Existing phone number              | HTTP 400 — "Phone already registered"  | ✅ Pass |
| TC-AUTH-04 | Verify email OTP — valid code           | Correct 6-digit OTP within 5 min   | HTTP 200 — Email verified              | ✅ Pass |
| TC-AUTH-05 | Verify OTP — expired code               | Valid code but after 5 min expiry  | HTTP 400 — "OTP expired"               | ✅ Pass |
| TC-AUTH-06 | Verify OTP — already used               | Replay of previously used OTP      | HTTP 400 — "OTP already used"          | ✅ Pass |
| TC-AUTH-07 | Login without OTP verification          | Unverified user credentials        | HTTP 403 — "Account not verified"      | ✅ Pass |
| TC-AUTH-08 | Login with valid verified credentials   | Correct email + password, verified | HTTP 200 — JWT access + refresh tokens | ✅ Pass |
| TC-AUTH-09 | Login with wrong password               | Correct email, wrong password      | HTTP 401 — "Invalid credentials"       | ✅ Pass |
| TC-AUTH-10 | Access protected endpoint without token | No Authorization header            | HTTP 401 — "Authentication required"   | ✅ Pass |
| TC-AUTH-11 | Refresh JWT access token                | Valid refresh token                | HTTP 200 — New access token            | ✅ Pass |
| TC-AUTH-12 | Forgot password — valid email           | Registered email                   | HTTP 200 — Reset link sent to email    | ✅ Pass |
| TC-AUTH-13 | Reset password — valid token            | Valid token + new password         | HTTP 200 — Password updated            | ✅ Pass |
| TC-AUTH-14 | Reset password — expired token          | Token after 1 hour expiry          | HTTP 400 — "Token expired"             | ✅ Pass |
| TC-AUTH-15 | Rate limit on login endpoint            | 6 login attempts in 1 minute       | HTTP 429 — "Too many requests"         | ✅ Pass |

---

### Table 5.2 — Test Cases: Ride Management Module

| TC ID      | Test Case Description                     | Input                                     | Expected Output                                  | Status  |
| ---------- | ----------------------------------------- | ----------------------------------------- | ------------------------------------------------ | ------- |
| TC-RIDE-01 | Post ride without driver profile          | Authenticated user without driver profile | HTTP 403 — "Driver profile required"             | ✅ Pass |
| TC-RIDE-02 | Post ride with valid data                 | Route, date, seats=3, price=200           | HTTP 201 — Ride created, available_seats=3       | ✅ Pass |
| TC-RIDE-03 | Post ride with invalid seat count         | seats=0 or seats=9                        | HTTP 400 — Validation error                      | ✅ Pass |
| TC-RIDE-04 | Search rides — matching results           | from_city="Delhi", to="Agra", date=valid  | HTTP 200 — List of matching rides                | ✅ Pass |
| TC-RIDE-05 | Search rides — no results                 | No rides match the query                  | HTTP 200 — Empty list []                         | ✅ Pass |
| TC-RIDE-06 | View ride detail — valid ID               | Ride ID that exists                       | HTTP 200 — Full ride detail with driver info     | ✅ Pass |
| TC-RIDE-07 | View ride detail — invalid ID             | Non-existent ride ID                      | HTTP 404 — Not found                             | ✅ Pass |
| TC-RIDE-08 | Driver cancels own ride                   | Authenticated driver, valid ride ID       | HTTP 200 — Status updated to "cancelled"         | ✅ Pass |
| TC-RIDE-09 | Non-driver attempts to cancel ride        | Authenticated passenger                   | HTTP 403 — "You are not the driver of this ride" | ✅ Pass |
| TC-RIDE-10 | Ride auto-marked full on last seat booked | Booking fills last available seat         | Ride status changes to "full"                    | ✅ Pass |

---

### Table 5.3 — Test Cases: Booking Module

| TC ID      | Test Case Description               | Input                                       | Expected Output                                       | Status  |
| ---------- | ----------------------------------- | ------------------------------------------- | ----------------------------------------------------- | ------- |
| TC-BOOK-01 | Book 2 seats on a 4-seat ride       | Passenger, ride_id, seats_booked=2          | HTTP 201 — Booking created, ride.available_seats=2    | ✅ Pass |
| TC-BOOK-02 | Book more seats than available      | seats_booked > available_seats              | HTTP 400 — "Not enough seats available"               | ✅ Pass |
| TC-BOOK-03 | Concurrent booking — race condition | Two requests simultaneously for last seat   | One succeeds (201), one fails (400). No overbooking.  | ✅ Pass |
| TC-BOOK-04 | Driver books their own ride         | Driver user books their own ride ID         | HTTP 400 — "You cannot book your own ride"            | ✅ Pass |
| TC-BOOK-05 | View my bookings                    | Authenticated passenger                     | HTTP 200 — List of all passenger's bookings           | ✅ Pass |
| TC-BOOK-06 | Cancel a confirmed booking          | Passenger cancels confirmed booking         | HTTP 200 — Status="cancelled", seats restored to ride | ✅ Pass |
| TC-BOOK-07 | Cancel an already cancelled booking | Cancel request on already cancelled booking | HTTP 400 — "Booking already cancelled"                | ✅ Pass |
| TC-BOOK-08 | Submit review for completed booking | Valid rating 1–5, booking status=completed  | HTTP 201 — Review created, user rating updated        | ✅ Pass |
| TC-BOOK-09 | Submit duplicate review             | Second review for same booking              | HTTP 400 — "Review already submitted"                 | ✅ Pass |
| TC-BOOK-10 | Submit review with invalid rating   | Rating = 0 or 6                             | HTTP 400 — Validation error                           | ✅ Pass |

---

### Table 5.4 — Test Cases: Payment Module

| TC ID     | Test Case Description                              | Input                                              | Expected Output                                 | Status  |
| --------- | -------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------- | ------- |
| TC-PAY-01 | Create payment intent for pending booking          | Valid booking_id (status=pending)                  | HTTP 201 — {client_secret, payment_id} returned | ✅ Pass |
| TC-PAY-02 | Create payment intent for non-existent booking     | Invalid booking_id                                 | HTTP 404 — Not found                            | ✅ Pass |
| TC-PAY-03 | Create payment for booking belonging to other user | Passenger B tries to pay for Passenger A's booking | HTTP 403 — "Not your booking"                   | ✅ Pass |
| TC-PAY-04 | Confirm successful payment                         | Valid stripe_payment_intent_id, status=succeeded   | HTTP 200 — Booking confirmed, Payment succeeded | ✅ Pass |
| TC-PAY-05 | Attempt payment on already confirmed booking       | payment_id for confirmed booking                   | HTTP 400 — "Payment already processed"          | ✅ Pass |
| TC-PAY-06 | Payment fails (card declined simulation)           | Stripe test card 4000000000000002                  | Frontend shows error, booking remains "pending" | ✅ Pass |
| TC-PAY-07 | Booking expiry after 15 minutes without payment    | No payment within 15 min                           | Cron marks booking "expired", seats restored    | ✅ Pass |

---

### Table 5.5 — Test Cases: Chat Module

| TC ID      | Test Case Description                       | Input                                         | Expected Output                                        | Status  |
| ---------- | ------------------------------------------- | --------------------------------------------- | ------------------------------------------------------ | ------- |
| TC-CHAT-01 | Connect to ride chat as driver              | Valid JWT, ride_id (user is driver)           | WebSocket connection accepted                          | ✅ Pass |
| TC-CHAT-02 | Connect to ride chat as confirmed passenger | Valid JWT, ride_id (booking status=confirmed) | WebSocket connection accepted                          | ✅ Pass |
| TC-CHAT-03 | Connect to ride chat as non-participant     | Valid JWT, but user not in ride               | WebSocket connection closed (4003)                     | ✅ Pass |
| TC-CHAT-04 | Connect without JWT token                   | No token in query string                      | WebSocket connection closed (4001)                     | ✅ Pass |
| TC-CHAT-05 | Send a message in a chat room               | Text message from driver                      | Message broadcast to all room members; persisted in DB | ✅ Pass |
| TC-CHAT-06 | Retrieve message history                    | GET /api/chat/{ride_id}/messages/             | HTTP 200 — All past messages for the ride              | ✅ Pass |
| TC-CHAT-07 | Multiple users in chat room                 | Driver + 2 passengers connected               | All 3 receive messages simultaneously                  | ✅ Pass |

---

## 5.3 Sample Test Scenarios

### Scenario 1: End-to-End Ride Booking Flow

**Precondition:** Two registered, verified users — User A (driver with driver profile and a posted ride from Delhi to Agra on 15 April 2025, 3 seats, ₹300/seat) and User B (passenger).

**Steps:**

1. User B logs in → Receives JWT access token.
2. User B searches for rides: `GET /api/rides/?from_city=Delhi&to_city=Agra&date=2025-04-15`
3. System returns User A's ride in the results.
4. User B opens ride detail page → Sees 3 available seats, ₹300/seat.
5. User B selects 2 seats → Clicks "Book" → `POST /api/rides/bookings/` with `{ride_id: X, seats_booked: 2}`.
6. System atomically deducts 2 seats (ride.available_seats → 1), creates booking with status "pending".
7. User B is redirected to payment page.
8. `POST /api/payments/` creates Stripe Payment Intent → Returns client secret.
9. User B enters test card `4242 4242 4242 4242` in Stripe card element → Confirms payment.
10. `POST /api/payments/confirm/` receives intent ID → Verifies with Stripe → Updates booking status to "confirmed".
11. User B's booking appears as "Confirmed" in My Bookings.
12. User B connects to WebSocket: `ws://localhost:8000/ws/chat/X/?token=<JWT>` → Sends "Hi, what time exactly?"
13. User A (driver) receives message in real time in their chat interface.

**Expected Result:** Booking confirmed, payment recorded, seat count correct (1 remaining), real-time chat operational.

---

### Scenario 2: Overbooking Prevention Under Concurrency

**Precondition:** Ride Z has exactly 1 available seat. User B and User C simultaneously attempt to book.

**Steps:**

1. Both User B and User C send `POST /api/rides/bookings/` at the same time with `seats_booked=1`.
2. Django's database transaction with `select_for_update()` acquires a row-level lock on Ride Z.
3. The first transaction (e.g., User B) proceeds — deducts 1 seat, creates booking.
4. The second transaction (User C) finds `available_seats=0` → raises `ValidationError` → returns HTTP 400 "Not enough seats".
5. Ride Z's `available_seats` remains at 0 with exactly one booking.

**Expected Result:** Zero overbooking guaranteed. Only one booking is created.

---

## 5.4 UI Snapshots Description

The following section describes the key screens of the CommuteX frontend application.

### Figure 5.1 — Home Page (Ride Search Interface)

The home page features a full-width hero section with a gradient background displaying the CommuteX brand name and tagline. Below the hero is a prominently placed search card containing three input fields — **From City**, **To City**, and **Departure Date** — with a "Find Rides" button. The search card uses a glassmorphism design with a frosted blur background. The bottom section of the home page displays informational cards explaining "How It Works" in three steps: Search → Book → Ride.

### Figure 5.2 — Search Results Page

Upon submitting a search, the results page displays a list of ride cards. Each card shows:

- Driver name with profile image and star rating
- Vehicle model and number
- Route (From → To) with departure time
- Available seats as a visual indicator
- Ride preferences as pill badges (AC, Music, etc.)
- Price per seat with a "Book Now" CTA button.

Cards with no available seats are dimmed with a "Full" badge overlay. Unauthenticated users clicking "Book Now" are redirected to the login page.

### Figure 5.3 — Ride Detail & Booking Page

A dedicated page for each ride showing complete information:

- Driver profile card (name, photo, rating, total rides, vehicle details)
- Full route with pickup and drop locations
- Departure and estimated arrival times
- Seat selector (stepper input for 1–4 seats)
- Ride preferences displayed as labelled icons
- "Book Ride" button — disabled if ride is full or user is the driver

### Figure 5.4 — Payment Page (Stripe Integration)

A clean, minimal payment page displaying:

- Booking summary (route, seats, total amount in INR)
- Stripe Card Element (hosted iframe from Stripe.js) for secure card number, expiry, and CVC entry
- "Pay ₹XXX" button with loading state during processing
- Error message area for declined cards or network failures
- 15-minute countdown timer for the pending booking

### Figure 5.5 — User Dashboard

A personalised dashboard showing:

- User greeting with name and profile picture
- Quick stats: Total Bookings, Rides Posted, Rating
- Recent bookings table with status badges (Confirmed in green, Pending in amber, Cancelled in grey)
- Quick action buttons: "Post a Ride", "Search Rides", "View My Bookings"

### Figure 5.6 — Real-Time Chat Interface

A two-panel chat interface:

- Left panel: Ride details and list of participants (driver + confirmed passengers) with online indicators
- Right panel: Chat message stream with timestamps, grouped by sender
- Message input box at the bottom with send button
- Driver messages appear on the left with a "Driver" badge; own messages appear on the right
- New messages animate in smoothly using CSS transitions

---

---

# CHAPTER 6: ROLES AND RESPONSIBILITIES

The CommuteX project was executed as an individual final year project, with the candidate assuming multiple professional roles throughout the development lifecycle. The defined role structure below mirrors real-world software engineering team organisation and demonstrates comprehensive competence.

## 6.1 Project Roles and Contributions

### Role 1: Project Manager / Product Owner

**Responsibilities:**

- Defined the overall scope, timeline, and deliverables of the project in alignment with academic requirements.
- Broke down the project into development phases: Planning → Backend Development → Frontend Development → Integration → Testing → Documentation.
- Maintained a task backlog tracking feature development progress.
- Ensured the project timeline was adhered to with milestones at the end of each development phase.

**Key Deliverables:**

- Project scope document
- Feature priority list
- Weekly progress self-assessment

---

### Role 2: Backend Developer

**Responsibilities:**

- Designed and implemented the complete Django backend including all four application modules (`accounts`, `rides`, `payments`, `chat`).
- Implemented the custom `User` model with email-based authentication using `AbstractBaseUser`.
- Built all RESTful API endpoints using Django REST Framework (ViewSets, GenericAPIViews, custom serializers).
- Implemented JWT authentication using `djangorestframework-simplejwt` with access and refresh token handling.
- Designed and implemented the OTP verification system with cryptographically secure code generation using Python's `secrets` module.
- Built the atomic seat booking mechanism using `select_for_update()` and `F()` expressions.
- Integrated Stripe SDK for payment intent creation and confirmation.
- Integrated Twilio SDK for SMS OTP delivery and Django SMTP for email delivery.
- Configured Django Channels with a Redis channel layer for WebSocket-based real-time chat.
- Implemented the WebSocket consumer with JWT-based authentication and ride membership verification.
- Configured rate limiting on sensitive endpoints using `django-ratelimit`.
- Set up CORS headers and CSRF protection for frontend communication security.

**Technologies Used:** Django 4.2, DRF, SimpleJWT, Django Channels 4.0, Daphne, Redis, Stripe SDK, Twilio SDK, SQLite/PostgreSQL, Pillow

---

### Role 3: Frontend Developer

**Responsibilities:**

- Designed and implemented the complete React.js single-page application using Vite as the build tool.
- Configured Redux Toolkit with three slices: `authSlice`, `ridesSlice`, `bookingsSlice`.
- Implemented Axios instance with JWT header injection and automatic token refresh interceptors.
- Built all 15 page components: Home, Login, Register, VerifyOTP, ForgotPassword, ResetPassword, Dashboard, Profile, PostRide, SearchRides, RideDetail, MyBookings, Payment, Chat, AdminPanel.
- Implemented React Router v6 for SPA navigation with `ProtectedRoute` and `AdminRoute` guards.
- Integrated Stripe.js for client-side payment collection using the Stripe Card Element (iframe).
- Built the real-time WebSocket chat interface with auto-reconnection and live message rendering.
- Designed the responsive CSS layout using Vanilla CSS with CSS custom properties for theming.

**Technologies Used:** React.js 18, Redux Toolkit, React Router v6, Axios, Stripe.js, WebSocket API, Vite

---

### Role 4: UI/UX Designer

**Responsibilities:**

- Designed the visual layout and user flow for all application screens.
- Selected a harmonious colour palette based on blues and teals to convey trust and reliability.
- Designed system-wide typography, card layouts, badge styles, and form components in `index.css`.
- Ensured consistent visual hierarchy across all pages using standardised heading sizes, button styles, and spacing.
- Applied glassmorphism design patterns for the hero section and search cards.
- Ensured full responsiveness across desktop, tablet, and mobile viewpoints.

---

### Role 5: Database Designer

**Responsibilities:**

- Designed the complete relational database schema from entity identification to ER diagram construction.
- Normalised the schema to Third Normal Form (3NF) to eliminate data redundancy.
- Defined all database-level constraints: CHECK constraints for seat bounds, UNIQUE constraints for email/phone/car number, composite indexes for query optimisation.
- Authored all Django model classes with appropriate field types, validators, and meta options.
- Implemented custom `save()` methods for derived field computation (rating update, OTP generation, seat auto-fill).

---

### Role 6: QA / Test Engineer

**Responsibilities:**

- Designed a comprehensive test strategy covering unit, integration, and system testing.
- Authored and executed 42 test cases across all six major modules.
- Conducted concurrent request testing to validate race condition prevention in seat booking.
- Performed security testing including OTP replay attacks, JWT manipulation, and unauthorised access attempts.
- Documented all test cases with inputs, expected outputs, and pass/fail results.
- Tested Stripe payment flows using Stripe test card numbers and the Stripe CLI for webhook simulation.

---

---

# CHAPTER 7: CONCLUSION

## 7.1 Summary

CommuteX is a fully functional, production-ready carpooling platform developed as a B.Tech final year project by a single developer, demonstrating end-to-end competence in modern full-stack web application development. The project addresses a genuine real-world problem — the underutilisation of private vehicles and the resulting traffic congestion, fuel waste, and carbon emissions in Indian cities — through a technology-driven, user-friendly solution.

The platform was built using an industry-standard technology stack: **Django + DRF** for a robust RESTful backend, **Django Channels** for real-time WebSocket communication, **React.js + Redux Toolkit** for a responsive SPA frontend, **JWT** for stateless authentication, **Stripe** for secure payment processing, and **Twilio** for SMS-based OTP delivery.

All major functional requirements were successfully implemented, including:

- A two-factor OTP-based registration flow
- A ride posting and discovery system with flexible search and filtering
- An atomic, race-condition-safe seat booking mechanism
- A Stripe-integrated payment pipeline
- A real-time group chat system for in-ride communication
- A post-ride review and rating system
- A dedicated admin panel for platform management

The system design follows established software engineering principles: clean separation of concerns through a three-tier architecture, database normalisation to 3NF, REST API design best practices, and secure-by-default configuration patterns.

---

## 7.2 Achievements

Over the course of this project, the following notable achievements were accomplished:

1. **Zero Overbooking Guarantee:** Successfully implemented and validated an atomic seat reservation mechanism using PostgreSQL row-level locking and Django's `F()` expression, eliminating the classic race condition in concurrent booking systems.

2. **Cryptographic Security:** All OTP codes are generated using Python's `secrets` module (CSPRNG), not the standard `random` module, ensuring security compliance with OWASP recommendations.

3. **Full Real-Time Infrastructure:** A complete WebSocket-based group chat system was implemented from scratch using Django Channels, including JWT-based authentication, ride membership enforcement, message persistence, and Redis-backed channel groups.

4. **End-to-End Payment Integration:** A complete Stripe payment pipeline was integrated, covering payment intent creation, client-side card collection via Stripe Elements, and server-side confirmation with booking status propagation.

5. **Production-Grade ASGI Deployment:** The application is configured to run on Daphne, a production ASGI server, supporting both HTTP (REST API) and WebSocket (Chat) traffic on a single server process.

6. **Security Hardening:** Rate limiting, CORS configuration, CSRF protection, JWT blacklisting on logout, and input validation at both serializer and database levels were all implemented, making the platform suitable for production deployment.

---

## 7.3 Future Enhancements

The following enhancements are planned for future versions of CommuteX:

### 7.3.1 Technical Enhancements

| Enhancement                  | Description                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Mobile Application**       | Develop native iOS and Android apps using React Native to extend the platform's reach beyond web browsers.                           |
| **Live GPS Tracking**        | Integrate Google Maps Platform to provide real-time driver location tracking during an active ride.                                  |
| **Push Notifications**       | Implement Firebase Cloud Messaging (FCM) for push notifications on booking confirmations, chat messages, and ride status changes.    |
| **Background Task Queue**    | Replace management command-based booking expiry with Celery + Redis Beat for scheduled, asynchronous task execution.                 |
| **ML Ride Matching**         | Use collaborative filtering or route similarity algorithms to proactively suggest rides to passengers based on their travel history. |
| **Advanced Admin Analytics** | Build a real-time analytics dashboard for administrators with ride volume charts, revenue tracking, and user growth metrics.         |

### 7.3.2 Business Enhancements

| Enhancement               | Description                                                                                               |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Driver Verification**   | Integrate with third-party APIs (e.g., Digilocker) for DL and RC (Registration Certificate) verification. |
| **Cancellation Policies** | Implement a tiered refund policy based on cancellation timing relative to departure.                      |
| **Referral Program**      | Add a referral and reward system to drive organic user acquisition.                                       |
| **Multi-City Expansion**  | Expand intercity route database with predefined popular corridors and waypoint support.                   |
| **In-App Wallet**         | Implement a virtual wallet for faster repeat payments and cashback on bookings.                           |

---

---

# APPENDIX A: API ENDPOINTS SUMMARY

### Table A.1 — Authentication API Endpoints

| Method         | Endpoint                         | Auth          | Description                                 |
| -------------- | -------------------------------- | ------------- | ------------------------------------------- |
| POST           | `/api/accounts/register/`        | None          | Register new user (triggers OTP generation) |
| POST           | `/api/accounts/verify-otp/`      | None          | Verify email or phone OTP                   |
| POST           | `/api/accounts/resend-otp/`      | None          | Resend OTP to email or phone                |
| POST           | `/api/accounts/login/`           | None          | Login — returns JWT access + refresh tokens |
| POST           | `/api/accounts/logout/`          | JWT           | Logout — blacklists refresh token           |
| POST           | `/api/accounts/token/refresh/`   | Refresh Token | Get new access token                        |
| GET/PATCH      | `/api/accounts/profile/`         | JWT           | View and update user profile                |
| GET/POST/PATCH | `/api/accounts/driver-profile/`  | JWT           | Create or update driver profile             |
| POST           | `/api/accounts/forgot-password/` | None          | Request password reset email                |
| POST           | `/api/accounts/reset-password/`  | None          | Reset password using token                  |
| POST           | `/api/accounts/change-password/` | JWT           | Change password (authenticated)             |

---

### Table A.2 — Ride Management API Endpoints

| Method | Endpoint                                   | Auth         | Description                                       |
| ------ | ------------------------------------------ | ------------ | ------------------------------------------------- |
| GET    | `/api/rides/`                              | None         | Search/List all active rides (with filters)       |
| POST   | `/api/rides/`                              | JWT (Driver) | Post a new ride                                   |
| GET    | `/api/rides/my/`                           | JWT          | List all rides posted by authenticated driver     |
| GET    | `/api/rides/{id}/`                         | None         | View full detail of a specific ride               |
| PATCH  | `/api/rides/{id}/`                         | JWT (Driver) | Update ride details                               |
| DELETE | `/api/rides/{id}/`                         | JWT (Driver) | Cancel / delete a ride                            |
| POST   | `/api/rides/bookings/`                     | JWT          | Create a new booking for a ride                   |
| GET    | `/api/rides/bookings/my/`                  | JWT          | List all bookings for the authenticated passenger |
| PATCH  | `/api/rides/bookings/{id}/cancel/`         | JWT          | Cancel a confirmed booking                        |
| POST   | `/api/rides/bookings/{booking_id}/review/` | JWT          | Submit a post-ride review                         |

_Filter parameters for `GET /api/rides/`: `from_city`, `to_city`, `date`, `min_seats`, `max_price`, `preferences`_

---

### Table A.3 — Payment API Endpoints

| Method | Endpoint                      | Auth | Description                                |
| ------ | ----------------------------- | ---- | ------------------------------------------ |
| POST   | `/api/payments/`              | JWT  | Create Stripe Payment Intent for a booking |
| POST   | `/api/payments/confirm/`      | JWT  | Confirm payment and update booking status  |
| GET    | `/api/payments/{booking_id}/` | JWT  | View payment status for a specific booking |

---

### Table A.4 — Chat API Endpoints

| Method | Endpoint                                   | Auth              | Description                                  |
| ------ | ------------------------------------------ | ----------------- | -------------------------------------------- |
| GET    | `/api/chat/{ride_id}/messages/`            | JWT               | Retrieve historical chat messages for a ride |
| WS     | `ws://host/ws/chat/{ride_id}/?token=<JWT>` | JWT (query param) | WebSocket connection for real-time messaging |

---

---

# APPENDIX B: TOOLS AND TECHNOLOGIES USED

### Table B.1 — Tools and Technologies Summary

| Category               | Technology                    | Version  | Purpose                                        |
| ---------------------- | ----------------------------- | -------- | ---------------------------------------------- |
| **Backend Framework**  | Django                        | 4.2.9    | Core web application framework, ORM, admin     |
| **REST API**           | Django REST Framework         | 3.14.0   | API views, serializers, authentication         |
| **JWT Auth**           | djangorestframework-simplejwt | 5.3.1    | Access/refresh token management                |
| **Real-Time**          | Django Channels               | 4.0.0    | WebSocket consumer and ASGI support            |
| **Real-Time**          | channels-redis                | 4.2.0    | Redis-backed channel layer for group messaging |
| **ASGI Server**        | Daphne                        | 4.0.0    | Production ASGI server for HTTP + WebSocket    |
| **CORS**               | django-cors-headers           | 4.3.1    | Cross-origin request policy management         |
| **Rate Limiting**      | django-ratelimit              | 4.1.0    | Brute-force and abuse prevention               |
| **Payments**           | Stripe Python SDK             | 7.12.0   | Payment intent creation and management         |
| **SMS**                | Twilio Python SDK             | 8.12.0   | OTP delivery via SMS                           |
| **Image Processing**   | Pillow                        | 10.2.0   | Profile picture and car image upload handling  |
| **Cache / MQ**         | Redis                         | 5.0.1    | Channel layer for WebSocket, task queue cache  |
| **Database (Dev)**     | SQLite 3                      | Built-in | Development and testing database               |
| **Database (Prod)**    | PostgreSQL                    | 15+      | Production relational database                 |
| **DB Driver**          | psycopg2-binary               | 2.9.9    | Python–PostgreSQL connection driver            |
| **Env Management**     | python-dotenv                 | 1.0.1    | `.env` file loading for secrets management     |
| **Frontend Framework** | React.js                      | 18+      | UI component library (SPA)                     |
| **Build Tool**         | Vite                          | 5+       | Fast frontend development server and bundler   |
| **State Management**   | Redux Toolkit                 | 2+       | Centralised application state management       |
| **Routing**            | React Router                  | v6       | Client-side SPA route management               |
| **HTTP Client**        | Axios                         | 1+       | API call management with interceptors          |
| **Payment (Frontend)** | Stripe.js / React Stripe      | Latest   | Stripe Card Element for secure card input      |
| **Version Control**    | Git + GitHub                  | —        | Source code version control and backup         |
| **API Testing**        | Postman                       | —        | Manual API endpoint testing                    |
| **Code Editor**        | Visual Studio Code            | —        | Primary development IDE                        |
| **OS (Dev)**           | Windows 11                    | —        | Development operating system                   |

---

---

# REFERENCES

1. Django Software Foundation. (2024). _Django Documentation — Version 4.2_. Retrieved from https://docs.djangoproject.com/en/4.2/

2. Encode OSS Ltd. (2024). _Django REST Framework Documentation_. Retrieved from https://www.django-rest-framework.org/

3. Django Channels Team. (2024). _Django Channels Documentation_. Retrieved from https://channels.readthedocs.io/en/stable/

4. SimpleJWT Contributors. (2024). _djangorestframework-simplejwt Documentation_. Retrieved from https://django-rest-framework-simplejwt.readthedocs.io/

5. Stripe Inc. (2024). _Stripe Developer Documentation — Payment Intents API_. Retrieved from https://stripe.com/docs/payments/payment-intents

6. Twilio Inc. (2024). _Twilio Programmable SMS — Python Quickstart_. Retrieved from https://www.twilio.com/docs/sms/quickstart/python

7. Meta Open Source. (2024). _React Documentation — React 18_. Retrieved from https://react.dev/

8. Redux Team. (2024). _Redux Toolkit Documentation_. Retrieved from https://redux-toolkit.js.org/

9. Remix Run. (2024). _React Router v6 Documentation_. Retrieved from https://reactrouter.com/en/main

10. OWASP Foundation. (2023). _OWASP Top Ten Web Application Security Risks_. Retrieved from https://owasp.org/www-project-top-ten/

11. PostgreSQL Global Development Group. (2024). _PostgreSQL 15 Documentation_. Retrieved from https://www.postgresql.org/docs/15/

12. Redis Labs. (2024). _Redis Documentation_. Retrieved from https://redis.io/docs/

13. NITI Aayog. (2021). _Safer and Greener Urban Mobility in India_. Government of India Publication.

14. Sommerville, I. (2016). _Software Engineering_ (10th ed.). Pearson Education.

15. Date, C. J. (2004). _An Introduction to Database Systems_ (8th ed.). Pearson Addison-Wesley.

---

_[End of Report]_

---

**Lloyd Institute of Engineering & Technology**
**Department of Computer Science & Engineering**
**B.Tech Final Year Project — Academic Year 2024–2025**
