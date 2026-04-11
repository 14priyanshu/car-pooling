## TABLE OF CONTENTS

| Chapter | Title                                      | Page No. |
| ------- | ------------------------------------------ | -------- |
| —       | Cover Page                                 | i        |
| —       | Declaration by Candidate                   | ii       |
| —       | Certificate by Company                     | iii      |
| —       | Acknowledgement                            | iv       |
| —       | Abstract                                   | v        |
| —       | Table of Contents                          | vi       |
| —       | List of Tables                             | vii      |
| —       | List of Figures                            | viii     |
| —       | List of Symbols & Abbreviations            | ix       |
| **1**   | **Introduction**                           | 1        |
| 1.1     | Overview of CommuteX                     | 1        |
| 1.2     | Problem Statement                          | 2        |
| 1.3     | Objectives of the Project                  | 3        |
| 1.4     | Scope of the Project                       | 3        |
| **2**   | **Requirements and Analysis**              | 5        |
| 2.1     | Functional Requirements                    | 5        |
| 2.2     | Non-Functional Requirements                | 7        |
| 2.3     | Use Case Diagram                           | 8        |
| **3**   | **Software Design**                        | 10       |
| 3.1     | System Architecture                        | 10       |
| 3.2     | Data Flow Diagram (DFD)                    | 12       |
| 3.3     | Activity Diagram                           | 14       |
| 3.4     | Sequence Diagram                           | 15       |
| **4**   | **Database Design**                        | 18       |
| 4.1     | Database Overview                          | 18       |
| 4.2     | Entity-Relationship (ER) Diagram           | 19       |
| 4.3     | Table Descriptions                         | 20       |
| **5**   | **Testing**                                | 28       |
| 5.1     | Test Strategy                              | 28       |
| 5.2     | Test Cases                                 | 29       |
| 5.3     | Sample Test Scenarios                      | 34       |
| 5.4     | UI Snapshots Description                   | 35       |
| **6**   | **Roles and Responsibilities**             | 37       |
| **7**   | **Conclusion**                             | 39       |
| 7.1     | Summary                                    | 39       |
| 7.2     | Achievements                               | 40       |
| 7.3     | Future Enhancements                        | 40       |
| —       | **Appendix A** — API Endpoints Summary     | 42       |
| —       | **Appendix B** — Tools & Technologies Used | 45       |
| —       | References                                 | 47       |

---

## LIST OF TABLES

| Table No. | Title                                        | Page No. |
| --------- | -------------------------------------------- | -------- |
| 2.1       | Functional Requirements Summary              | 6        |
| 2.2       | Non-Functional Requirements                  | 7        |
| 4.1       | Users Table — Field Descriptions             | 21       |
| 4.2       | Driver Profiles Table — Field Descriptions   | 22       |
| 4.3       | OTP Verifications Table — Field Descriptions | 23       |
| 4.4       | Rides Table — Field Descriptions             | 24       |
| 4.5       | Bookings Table — Field Descriptions          | 25       |
| 4.6       | Payments Table — Field Descriptions          | 26       |
| 4.7       | Chat Messages Table — Field Descriptions     | 27       |
| 4.8       | Reviews Table — Field Descriptions           | 27       |
| 5.1       | Test Cases — Authentication Module           | 29       |
| 5.2       | Test Cases — Ride Management Module          | 30       |
| 5.3       | Test Cases — Booking Module                  | 31       |
| 5.4       | Test Cases — Payment Module                  | 32       |
| 5.5       | Test Cases — Chat Module                     | 33       |
| A.1       | Authentication API Endpoints                 | 42       |
| A.2       | Ride Management API Endpoints                | 43       |
| A.3       | Payment API Endpoints                        | 44       |
| A.4       | Chat API Endpoints                           | 44       |
| B.1       | Tools and Technologies Summary               | 45       |

---

## LIST OF FIGURES

| Figure No. | Title                                           | Page No. |
| ---------- | ----------------------------------------------- | -------- |
| 1.1        | High-Level System Overview                      | 2        |
| 2.1        | Use Case Diagram — CommuteX                   | 9        |
| 3.1        | Three-Tier System Architecture                  | 11       |
| 3.2        | Level-0 DFD (Context Diagram)                   | 12       |
| 3.3        | Level-1 DFD — Core Processes                    | 13       |
| 3.4        | Activity Diagram — Ride Booking Flow            | 14       |
| 3.5        | Sequence Diagram — User Registration & OTP Flow | 15       |
| 3.6        | Sequence Diagram — Ride Booking & Payment Flow  | 16       |
| 3.7        | Sequence Diagram — Real-Time Chat (WebSocket)   | 17       |
| 4.1        | Entity-Relationship (ER) Diagram                | 19       |
| 5.1        | Home Page — Ride Search Interface               | 35       |
| 5.2        | Search Results Page                             | 35       |
| 5.3        | Ride Detail & Booking Page                      | 36       |
| 5.4        | Payment Page (Stripe Integration)               | 36       |
| 5.5        | User Dashboard                                  | 36       |
| 5.6        | Real-Time Chat Interface                        | 37       |

---

## LIST OF SYMBOLS AND ABBREVIATIONS

| Symbol / Abbreviation | Full Form                             |
| --------------------- | ------------------------------------- |
| API                   | Application Programming Interface     |
| ASGI                  | Asynchronous Server Gateway Interface |
| CRUD                  | Create, Read, Update, Delete          |
| CSE                   | Computer Science and Engineering      |
| DB                    | Database                              |
| DFD                   | Data Flow Diagram                     |
| DRF                   | Django REST Framework                 |
| ER                    | Entity-Relationship                   |
| HTTPS                 | HyperText Transfer Protocol Secure    |
| INR                   | Indian Rupee                          |
| JWT                   | JSON Web Token                        |
| ORM                   | Object-Relational Mapping             |
| OTP                   | One-Time Password                     |
| REST                  | Representational State Transfer       |
| SPA                   | Single Page Application               |
| SMTP                  | Simple Mail Transfer Protocol         |
| SQL                   | Structured Query Language             |
| SQLite                | Self-Contained SQL Database Engine    |
| PostgreSQL            | Post Ingres SQL (Open-source RDBMS)   |
| UI                    | User Interface                        |
| UX                    | User Experience                       |
| UUID                  | Universally Unique Identifier         |
| WSGI                  | Web Server Gateway Interface          |
| XSS                   | Cross-Site Scripting                  |
| CSRF                  | Cross-Site Request Forgery            |

---

---

# CHAPTER 1: INTRODUCTION

## 1.1 Overview of CommuteX

CommuteX is a full-stack, real-time carpooling web platform that connects private vehicle owners (drivers) willing to share their journey with passengers travelling along the same route. Built entirely with modern open-source technologies, the platform offers a seamless, end-to-end experience — from user registration and ride discovery to secure payment processing and in-ride communication.

The platform is designed to serve the urban Indian commuter market, where daily office commuters, college students, and long-distance intercity travellers frequently face challenges of affordability, last-mile connectivity, and environmental sustainability. CommuteX addresses these challenges by allowing drivers to recover travel costs while offering passengers a comfortable and affordable travel alternative.

From a technical perspective, CommuteX operates as a **three-tier web application**:

- **Presentation Tier:** A React.js Single Page Application (SPA) with Redux Toolkit for state management, offering a responsive and dynamic user interface.
- **Logic Tier:** A Django-based backend exposing a RESTful API via Django REST Framework (DRF) and a WebSocket server via Django Channels for real-time chat.
- **Data Tier:** An SQLite database (development) / PostgreSQL (production) managing all persistent data.

The system supports three classes of users:

1. **Passengers** — Search for available rides, book seats, make payments, and chat with drivers.
2. **Drivers** — Post rides with pricing and preferences, manage bookings, track earnings, and chat with passengers.
3. **Administrators** — Monitor platform activity, manage user accounts, and oversee ride listings through a dedicated admin panel.

## 1.2 Problem Statement

India's urban transportation landscape is characterised by severe traffic congestion, insufficient public transport networks, and rising fuel costs. According to the NITI Aayog's Urban Mobility Report, private cars account for nearly 60% of urban traffic volume despite carrying less than 20% of commuters. The average vehicle occupancy on Indian roads is a mere 1.2 persons per vehicle — a gross underutilisation of road capacity.

Existing transportation solutions face the following critical challenges:

**1. Affordability:** Taxi and ride-hailing services such as Ola and Uber have become increasingly expensive due to surge pricing, making daily commuting financially unsustainable for many users.

**2. Environmental Impact:** The excessive use of personal vehicles contributes significantly to urban air pollution and greenhouse gas emissions. Studies indicate that switching even 10% of solo drivers to carpooling could reduce city traffic by up to 40%.

**3. Lack of Trusted Platforms:** While informal carpooling (shared autos, office pools) is practised, no widely adopted, technology-driven platform exists in India that offers verified users, structured payments, and real-time coordination.

**4. Safety Concerns:** The absence of OTP-based verification, driver profiling, and post-ride rating systems in informal arrangements leaves commuters exposed to safety risks.

**5. Coordination Difficulties:** Without a dedicated communication channel, coordinating pickup times, locations, and changes in plans between drivers and passengers proves cumbersome.

CommuteX addresses all of the above through a secure, verified, payment-integrated, and real-time-communication-enabled platform.

## 1.3 Objectives of the Project

The primary objectives of the CommuteX project are as follows:

1. **To design and develop** a functional, full-stack carpooling web application using Django (backend) and React.js (frontend).
2. **To implement secure user authentication** using JSON Web Tokens (JWT) with a mandatory two-step OTP verification via email and SMS.
3. **To build a robust ride management system** allowing drivers to post rides with custom preferences and passengers to search and filter rides by city, date, and availability.
4. **To implement an atomic seat booking mechanism** that prevents overbooking through database-level locking (`select_for_update`) and atomic F-expression updates.
5. **To integrate Stripe payment processing** for handling online payments with payment intent creation and status tracking.
6. **To develop a real-time group chat feature** using Django Channels and WebSockets, allowing in-ride communication between the driver and all confirmed passengers.
7. **To implement a post-ride review and rating system** enabling passengers and drivers to rate each other, with automatic recalculation of user ratings.
8. **To build an administrative panel** allowing platform administrators to monitor users, rides, bookings, and manage the platform.
9. **To ensure platform security** through rate limiting on sensitive endpoints, CORS configuration, CSRF protection, and input validation.

## 1.4 Scope of the Project

The scope of CommuteX encompasses the following areas:

**In Scope:**

- **User Management:** Registration with dual OTP verification (email + phone), login/logout with JWT, profile management, password change and reset.
- **Driver Functionality:** Driver profile creation with vehicle details and preferences, ride posting with full route information, seat management, and booking approval/rejection.
- **Passenger Functionality:** Ride discovery via city and date search, detailed ride view with driver info, seat booking with payment integration.
- **Payment System:** Stripe-based payment intent creation, client-side payment confirmation, payment status tracking, and booking status updates upon payment success.
- **Real-Time Chat:** Ride-specific group chat rooms using WebSocket connections, message persistence in the database, and read status tracking.
- **Review System:** One review per booking, star-based rating (1–5), and automatic aggregation of driver/passenger ratings.
- **Admin Panel:** User listing, block/unblock functionality, ride moderation, and booking oversight.

**Out of Scope:**

- Mobile applications (iOS/Android) — The current implementation is web-only.
- Geo-tracking or live GPS tracking of vehicles during a ride.
- Multi-currency support — The platform operates exclusively in Indian Rupees (INR).
- Advanced analytics dashboards for business intelligence reporting.
- Machine learning-based ride matching or recommendation algorithms.

---

---

# CHAPTER 2: REQUIREMENTS AND ANALYSIS

## 2.1 Functional Requirements

Functional requirements define the specific behaviours and functionalities that the CommuteX system must provide. These are categorised by module below.

### FR-1: User Authentication Module

| ID     | Requirement                                                                                                                   |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| FR-1.1 | The system shall allow new users to register using a unique email address and phone number.                                   |
| FR-1.2 | Upon registration, the system shall send a 6-digit OTP to both the user's registered email address and phone number.          |
| FR-1.3 | The OTP shall be cryptographically generated using Python's `secrets` module and shall expire within 5 minutes of generation. |
| FR-1.4 | The system shall not issue JWT access tokens until both the email OTP and phone OTP are verified.                             |
| FR-1.5 | The system shall allow users to request a resend of an OTP in case of non-receipt.                                            |
| FR-1.6 | Authenticated users shall receive a JWT access token (short-lived) and a refresh token (long-lived) upon successful login.    |
| FR-1.7 | The system shall provide a forgot password flow using a secure token sent via email.                                          |
| FR-1.8 | Authenticated users shall be able to change their password from their profile page.                                           |

### FR-2: User Profile Module

| ID     | Requirement                                                                                                                |
| ------ | -------------------------------------------------------------------------------------------------------------------------- |
| FR-2.1 | Users shall be able to view and update their profile information including full name, phone, and profile picture.          |
| FR-2.2 | Users who wish to post rides shall be able to create a driver profile with vehicle details (model, number, colour, image). |
| FR-2.3 | The system shall display a user's average rating and total rides completed on their profile.                               |

### FR-3: Ride Management Module

| ID     | Requirement                                                                                                                                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-3.1 | Authenticated users with a driver profile shall be able to post a new ride, specifying origin city/address, destination city/address, departure date, time, number of seats, and price per seat. |
| FR-3.2 | Drivers shall be able to specify ride preferences (AC, music, pets, smoking, luggage).                                                                                                           |
| FR-3.3 | All users (including unauthenticated) shall be able to search for rides by source city, destination city, and departure date.                                                                    |
| FR-3.4 | The system shall display ride listing cards with driver name, rating, vehicle info, preferences, available seats, and price.                                                                     |
| FR-3.5 | Authenticated users shall be able to view a detailed ride page before booking.                                                                                                                   |
| FR-3.6 | Drivers shall be able to view, update status, and cancel their posted rides.                                                                                                                     |
| FR-3.7 | The system shall automatically mark a ride as "Full" when all seats are booked.                                                                                                                  |

### FR-4: Booking Module

| ID     | Requirement                                                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| FR-4.1 | Passengers shall be able to book one or more seats on an available ride.                                                                |
| FR-4.2 | The system shall atomically deduct the requested seat count from ride availability using database-level locking to prevent overbooking. |
| FR-4.3 | A newly created booking shall have a "pending" status and shall expire in 15 minutes if payment is not completed.                       |
| FR-4.4 | Passengers shall be able to view all their past and upcoming bookings in a dedicated "My Bookings" section.                             |
| FR-4.5 | Passengers shall be able to cancel a confirmed booking, subject to platform cancellation rules.                                         |
| FR-4.6 | Upon booking cancellation, the released seats shall be restored to the ride.                                                            |

### FR-5: Payment Module

| ID     | Requirement                                                                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| FR-5.1 | The system shall create a Stripe Payment Intent for each booking and return a client secret to the frontend. |
| FR-5.2 | The frontend shall use Stripe.js to collect payment card details and confirm the payment securely.           |
| FR-5.3 | Upon successful payment, the booking status shall be updated from "pending" to "confirmed".                  |
| FR-5.4 | Payment records shall store the Stripe Payment Intent ID, amount, currency, and status for audit purposes.   |
| FR-5.5 | Refund handling shall be supported for cancelled bookings via the payment record status update.              |

### FR-6: Real-Time Chat Module

| ID     | Requirement                                                                                                           |
| ------ | --------------------------------------------------------------------------------------------------------------------- |
| FR-6.1 | The system shall provide a ride-specific group chat room accessible to the driver and all confirmed passengers.       |
| FR-6.2 | Messages shall be transmitted in real time using WebSocket connections.                                               |
| FR-6.3 | All chat messages shall be persisted in the database for retrieval upon reconnection.                                 |
| FR-6.4 | Users who are not part of a ride (not driver or confirmed passenger) shall be denied access to that ride's chat room. |

### FR-7: Review Module

| ID     | Requirement                                                                                                  |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| FR-7.1 | After a ride is completed, users shall be able to leave a star rating (1–5) and text comment for each other. |
| FR-7.2 | Only one review per booking shall be allowed.                                                                |
| FR-7.3 | Submitting a review shall automatically trigger recalculation of the reviewed user's average rating.         |

---

## 2.2 Non-Functional Requirements

**Table 2.2 — Non-Functional Requirements**

| Category            | Requirement                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Performance**     | API response time for standard requests (list/detail views) shall not exceed 500ms under normal load.                                      |
| **Scalability**     | The backend architecture (ASGI + Channels + Redis) shall support horizontal scaling to handle increasing concurrent WebSocket connections. |
| **Security**        | All passwords shall be hashed using Django's PBKDF2 algorithm. JWT secrets shall be stored securely in environment variables.              |
| **Security**        | Sensitive endpoints (login, OTP verify/resend, register) shall be rate-limited to prevent brute-force attacks.                             |
| **Security**        | CORS headers shall be configured to allow requests only from the authorised frontend origin.                                               |
| **Reliability**     | Seat booking shall use database transactions with row-level locking to guarantee data consistency under concurrent requests.               |
| **Availability**    | The platform shall achieve 99.5% uptime using production-grade ASGI server (Daphne) with process management.                               |
| **Usability**       | The frontend shall be fully responsive, supporting desktop, tablet, and mobile screen sizes.                                               |
| **Maintainability** | Code shall follow PEP 8 style guidelines on the backend and ESLint standards on the frontend.                                              |
| **Data Integrity**  | Database-level constraints shall enforce that `available_seats >= 0` and `available_seats <= total_seats` at all times.                    |
| **Auditability**    | All payment records shall include Stripe transaction IDs for financial reconciliation.                                                     |

---

## 2.3 Use Case Diagram

### 2.3.1 Actors

The CommuteX system involves the following primary actors:

1. **Guest User** — An unauthenticated visitor who can browse the home page and perform ride searches.
2. **Passenger** — A registered, verified user who books rides and interacts with drivers.
3. **Driver** — A registered user with a driver profile who posts and manages rides.
4. **Administrator** — A privileged user (Django superuser or staff) who manages the platform.
5. **Stripe Gateway** — An external payment processing system.
6. **Twilio / SMTP** — External notification services for SMS and email delivery.

> Note: A single user may act as both a Passenger and a Driver — the roles are not mutually exclusive. A user becomes a driver by creating a Driver Profile and posting a ride.

### 2.3.2 Use Cases — Description

**Guest User Use Cases:**

- UC-01: View Home Page
- UC-02: Search Rides by City and Date
- UC-03: View Ride Detail Page
- UC-04: Register Account
- UC-05: Verify OTP (Email and Phone)
- UC-06: Login to Account

**Passenger Use Cases (extends Authenticated User):**

- UC-07: Book a Ride Seat
- UC-08: View My Bookings
- UC-09: Make Payment for Booking
- UC-10: Cancel a Booking
- UC-11: Chat with Driver (Real-Time)
- UC-12: Submit Post-Ride Review
- UC-13: View / Update Profile
- UC-14: Logout

**Driver Use Cases (extends Authenticated User with Driver Profile):**

- UC-15: Create / Update Driver Profile
- UC-16: Post a New Ride
- UC-17: View My Posted Rides
- UC-18: Cancel a Ride
- UC-19: View Bookings on My Rides
- UC-20: Chat with Passengers (Real-Time)

**Administrator Use Cases:**

- UC-21: View All Users
- UC-22: Block / Unblock a User
- UC-23: View All Rides
- UC-24: View All Bookings
- UC-25: Access Django Admin Panel

### 2.3.3 Use Case Diagram (Textual Representation)

```
┌─────────────────────────────────────────────────────────────────┐
│                        CommuteX System                         │
│                                                                  │
│  ┌──────────────┐    UC-01 View Home          ┌──────────────┐  │
│  │  Guest User  │──────────────────────────►  │              │  │
│  │              │    UC-02 Search Rides        │  Rides DB    │  │
│  │              │──────────────────────────►  │              │  │
│  │              │    UC-04 Register            └──────────────┘  │
│  │              │──────────────────────────►  ┌──────────────┐  │
│  └──────────────┘                             │  Email/SMS   │  │
│         │                                     │  (OTP Send)  │  │
│         │ extends                             └──────────────┘  │
│  ┌──────▼───────┐    UC-07 Book Ride                            │
│  │  Passenger   │──────────────────────────►  ┌──────────────┐  │
│  │              │    UC-09 Make Payment        │   Stripe     │  │
│  │              │──────────────────────────►  │   Gateway    │  │
│  │              │    UC-11 Chat (WS)           └──────────────┘  │
│  │              │──────────────────────────►  ┌──────────────┐  │
│  └──────────────┘                             │  WebSocket   │  │
│         │                                     │  Chat Server │  │
│         │ extends                             └──────────────┘  │
│  ┌──────▼───────┐    UC-16 Post Ride                            │
│  │    Driver    │──────────────────────────►  ┌──────────────┐  │
│  │              │    UC-18 Cancel Ride         │   Rides DB   │  │
│  │              │──────────────────────────►  └──────────────┘  │
│  └──────────────┘                                               │
│  ┌──────────────┐    UC-22 Block User                           │
│  │ Administrator│──────────────────────────►  ┌──────────────┐  │
│  │              │    UC-23 View All Rides      │  Admin API   │  │
│  │              │──────────────────────────►  └──────────────┘  │
│  └──────────────┘                                               │
└─────────────────────────────────────────────────────────────────┘
```
