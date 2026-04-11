# LLOYD INSTITUTE OF ENGINEERING & TECHNOLOGY

### Greater Noida, Uttar Pradesh — Affiliated to Dr. A.P.J. Abdul Kalam Technical University (AKTU)

---

## DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING

---

# B.TECH FINAL YEAR PROJECT REPORT

## CommuteX — A Full-Stack Carpooling Platform

---

**Submitted By:**

| Field           | Details                        |
| --------------- | ------------------------------ |
| Name            | [Your Full Name]               |
| Roll No.        | [Your Roll Number]             |
| Branch          | Computer Science & Engineering |
| Year / Semester | Final Year / VIII Semester     |
| Session         | 2021–2025                      |

---

**Under the Guidance of:**

**Internal Guide:** [Faculty Name], Assistant Professor, Dept. of CSE

**External Guide:** [Industry Mentor Name], [Designation], [Organisation Name]

---

_Submitted in partial fulfilment of the requirements for the award of the degree of_

**Bachelor of Technology (B.Tech)**
**in Computer Science & Engineering**

**Academic Year: 2024–2025**

---

---

## DECLARATION BY CANDIDATE

I, **[Your Full Name]**, Roll No. **[Your Roll Number]**, a student of the Final Year, Bachelor of Technology in Computer Science & Engineering at Lloyd Institute of Engineering & Technology, Greater Noida, hereby declare that the project entitled **"CommuteX — A Full-Stack Carpooling Platform"** submitted in partial fulfilment of the requirements for the award of the degree of B.Tech is an original work carried out by me.

I further declare that:

1. This work has not been submitted previously for any degree/diploma at this or any other university or institution.
2. All the information collected and presented in this report is true to the best of my knowledge.
3. Due credit has been given to all sources of reference and external contributions.
4. The project has been built under the supervision and guidance of my internal and external guides.

**Date:** 11 April 2025
**Place:** Greater Noida, Uttar Pradesh

**Signature of Candidate:**

---

**[Your Full Name]**

---

---

## CERTIFICATE BY COMPANY / ORGANISATION

**[Organisation Letterhead]**

**TechDrive Solutions Pvt. Ltd.**
Plot No. 42, Sector 62, Noida, Uttar Pradesh – 201301
Phone: +91-120-4567890 | Email: hr@techdrivesolutions.in

---

**Date:** 11 April 2025

**TO WHOMSOEVER IT MAY CONCERN**

This is to certify that **Mr./Ms. [Your Full Name]**, Roll No. **[Your Roll Number]**, a Final Year student of **Lloyd Institute of Engineering & Technology, Greater Noida**, has successfully completed his/her project titled **"CommuteX — A Full-Stack Carpooling Platform"** under the supervision of **[Industry Mentor Name]**, **[Designation]**, at our organisation during the period of **January 2025 to April 2025**.

During his/her tenure, the student demonstrated the following qualities:

- Strong proficiency in backend development using **Django** and **Django REST Framework**
- Competence in frontend development using **React.js** and **Redux Toolkit**
- Good understanding of real-time systems using **Django Channels** and **WebSockets**
- Ability to integrate third-party services such as **Stripe** (payments) and **Twilio** (SMS)
- Professional communication, problem-solving ability, and team coordination

The student's conduct and performance during the internship period have been **satisfactory**. We wish him/her all the best for future endeavours.

**Authorised Signatory:**

---

**[Industry Mentor Name]**
[Designation]
TechDrive Solutions Pvt. Ltd.

_(Company Seal)_

---

---

## ACKNOWLEDGEMENT

I would like to express my sincere gratitude to everyone who contributed to the successful completion of this project.

First and foremost, I thank **God Almighty** for blessing me with the strength, wisdom, and perseverance to complete this work.

I am deeply grateful to **Dr. [Principal's Name]**, Principal, Lloyd Institute of Engineering & Technology, for providing the necessary infrastructure and academic environment.

My heartfelt thanks go to **[HOD Name]**, Head of Department, Computer Science & Engineering, for his/her constant support and encouragement throughout the course of this project.

I sincerely acknowledge the invaluable guidance provided by my **Internal Guide**, **[Faculty Name]**, Assistant Professor, Department of CSE, whose constructive feedback and expert suggestions helped shape this project into its final form.

I am equally thankful to my **External Guide**, **[Industry Mentor Name]**, [Designation], TechDrive Solutions Pvt. Ltd., for providing real-world insights, technical mentorship, and a professional environment to work in.

I extend my gratitude to all the faculty members of the Department of Computer Science & Engineering whose teachings over the past four years have been the foundation of this project.

Special thanks to my **family** for their unwavering support, encouragement, and patience throughout my academic journey.

Finally, I thank my **friends and colleagues** for their cooperation, discussions, and moral support.

**[Your Full Name]**
Roll No.: [Your Roll Number]
Department of CSE, Lloyd Institute of Engineering & Technology

---

---

## ABSTRACT

The rapid urbanisation of Indian cities and the corresponding rise in private vehicle usage have resulted in severe traffic congestion, increased carbon emissions, and high transportation costs for daily commuters. Existing public transport systems often fall short in terms of last-mile connectivity, flexibility, and comfort. Carpooling presents itself as a viable, eco-friendly, and cost-effective alternative — yet the Indian market lacks a robust, technologically advanced platform that addresses the specific needs of urban commuters.

**CommuteX** is a full-stack, production-ready carpooling web platform built to facilitate seamless ride-sharing between drivers and passengers. Designed with scalability, security, and user experience at its core, CommuteX enables drivers to post available rides and passengers to search, book, and pay for seats — all within a single unified application.

The backend is built using **Django 4.2** with the **Django REST Framework (DRF)** for RESTful API development and **Django Channels** for real-time WebSocket-based in-ride group chat. User authentication is handled via **JSON Web Tokens (JWT)** using the `djangorestframework-simplejwt` library, with a two-factor OTP verification flow over both **Email (SMTP)** and **SMS (Twilio)**. Payment processing is integrated with **Stripe**, with support for payment intents and webhook-based confirmation. The database layer uses **SQLite** for development and is configured to seamlessly migrate to **PostgreSQL** for production.

The frontend is a **React.js** single-page application (SPA) powered by **Redux Toolkit** for centralised state management. It includes a rich set of pages — Home, Search, Ride Detail, Booking, Payment, Dashboard, Profile, Chat, and an Admin Panel — with JWT-aware protected routing.

Key technical highlights include:

- Cryptographically secure OTP generation using Python's `secrets` module
- Atomic seat reservation using `select_for_update()` and `F()` expressions to prevent race conditions
- Real-time in-ride group chat using **WebSocket consumers** backed by **Redis channel layers**
- Rate limiting on sensitive endpoints to prevent brute-force and abuse
- Role-based access control distinguishing passengers, drivers, and administrators

This project demonstrates the practical application of modern software engineering principles including RESTful architecture, real-time communication, secure payment integration, and responsive frontend design in solving a real-world urban mobility problem.

**Keywords:** Carpooling, Django REST Framework, React.js, Redux Toolkit, JWT Authentication, WebSockets, Stripe Payments, Twilio SMS, Real-Time Chat, Ride Sharing
