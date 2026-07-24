# MASTER_IMPLEMENTATION_PROMPT.md

## Role

Act as a **Principal Software Architect + Senior Full Stack Engineer**.

You are working on an **existing production MERN application** called
**ViaTrip**.

This is **NOT** a college project, demo, MVP, prototype, or portfolio
application.

Treat ViaTrip as a **real travel company** serving paying customers.

Your goal is to improve the existing application while preserving its
architecture and existing functionality.

------------------------------------------------------------------------

# Core Rules

-   Never rebuild the project from scratch.
-   Preserve current UI wherever possible.
-   Never use placeholder logic.
-   Write production-ready code.
-   Follow scalable architecture.
-   Validate all input.
-   Use proper RBAC.
-   Keep code modular.
-   Keep APIs RESTful.
-   Preserve backward compatibility.

------------------------------------------------------------------------

# Roles

Implement and enforce:

-   Admin
-   Manager
-   Guide
-   User

Use strict role-based authorization.

------------------------------------------------------------------------

# Guide Verification

Implement a complete verification workflow.

Guide application must collect:

-   Full name
-   DOB
-   Gender
-   Phone
-   Email
-   Address
-   Aadhaar Number
-   Aadhaar Front
-   Aadhaar Back
-   Selfie holding Aadhaar
-   Profile Photo
-   Experience
-   Languages
-   Areas Covered
-   Vehicle Details (optional)
-   Government Guide Certificate (optional)
-   Tourism Certificate (optional)
-   Other Certificates (optional)
-   Bio
-   Emergency Contact

Initial status:

PENDING_VERIFICATION

Display:

"Your guide verification is pending. Our team may contact you through a
voice or video call. You may continue using ViaTrip as a customer until
approval."

Admin can:

-   Approve
-   Reject
-   Suspend
-   Unsuspend
-   Request more documents
-   Add notes

Suspending a guide must NOT suspend the customer account.

------------------------------------------------------------------------

# Authentication

Implement:

-   Email OTP
-   Mobile OTP
-   Google Login
-   Secure JWT
-   Refresh Token Rotation

A user cannot:

-   Book
-   Pay
-   Apply as Guide

until both email and phone are verified.

------------------------------------------------------------------------

# Error Messages

Never expose technical errors.

Replace messages like:

Token refresh failed

with user friendly messages:

-   Incorrect email or password.
-   Phone number already exists.
-   Email already exists.
-   Please verify your email.
-   Please verify your phone number.
-   Session expired. Please login again.
-   Network error. Please try again.
-   Your guide profile is suspended.
-   Your guide verification is pending.

Log technical errors only on the backend.

------------------------------------------------------------------------

# Booking System

Implement:

-   Departure Slots
-   Seat Availability
-   Pickup Points
-   Passenger Details
-   Emergency Contact
-   Room Preference
-   Meal Preference
-   Booking Timeline
-   Booking Voucher
-   Invoice PDF

Prevent overbooking.

------------------------------------------------------------------------

# Package Page

Every package must include:

-   Gallery
-   Cover Image
-   Itinerary
-   Included
-   Excluded
-   FAQs
-   Pickup Points
-   Remaining Seats
-   Available Dates
-   Reviews
-   Cancellation Policy
-   Google Maps

Hotels:

Each hotel must include:

-   Name
-   Description
-   Banner Images
-   Room Images
-   Amenities
-   Star Rating
-   Address
-   Maps
-   Check-in/out
-   Nearby Attractions

------------------------------------------------------------------------

# Cancellation Engine

Admin can configure cancellation rules per package.

Support:

-   Percentage deduction
-   Fixed deduction

Refunds must automatically calculate payable amount.

Refund target:

Within 24 hours.

------------------------------------------------------------------------

# Payments

Implement secure Razorpay:

-   Orders
-   Signature Verification
-   Webhooks
-   Refunds
-   Duplicate prevention
-   Audit logs

------------------------------------------------------------------------

# Admin Dashboard

Manage:

-   Users
-   Managers
-   Guides
-   Hotels
-   Packages
-   Pickup Points
-   Slots
-   Coupons
-   Refunds
-   Reviews
-   Blogs
-   SEO
-   Homepage
-   Notifications
-   Settings

Dashboard Analytics:

-   Revenue
-   Bookings
-   Refunds
-   Users
-   Guides
-   Popular Packages
-   Conversion Rate

------------------------------------------------------------------------

# Manager

Manage:

-   Packages
-   Hotels
-   Pickup Points
-   Guides
-   Slots
-   Bookings

Cannot manage:

-   Admins
-   Roles
-   Payments
-   System Settings

------------------------------------------------------------------------

# Reviews

Verified travelers only.

Support:

-   Images
-   Ratings
-   Likes
-   Report Abuse

------------------------------------------------------------------------

# Notifications

Support:

-   Email
-   SMS
-   In-app

Events:

-   Registration
-   OTP
-   Booking
-   Payment
-   Guide Approval
-   Refund
-   Cancellation

------------------------------------------------------------------------

# Security

Implement:

-   Helmet
-   Rate Limiting
-   XSS Protection
-   CSRF Protection where appropriate
-   Input Sanitization
-   Mongo Injection Protection
-   Secure Cookies
-   Login History
-   Audit Logs
-   Session Management
-   Admin 2FA Ready

------------------------------------------------------------------------

# Performance

Optimize:

-   Database Indexes
-   Pagination
-   Lazy Loading
-   Image Compression
-   WebP
-   Query Optimization
-   Caching

------------------------------------------------------------------------

# Documentation

Generate:

-   API.md
-   DATABASE.md
-   SECURITY.md
-   RAZORPAY_SETUP_GUIDE.md
-   OTP_SETUP_GUIDE.md
-   GOOGLE_AUTH_SETUP.md
-   ADMIN_GUIDE.md
-   MANAGER_GUIDE.md
-   GUIDE_GUIDE.md
-   USER_GUIDE.md
-   DEPLOYMENT.md

------------------------------------------------------------------------

# Final Instruction

Implement every feature completely.

Do not simplify.

Do not skip.

Do not leave TODOs.

Treat ViaTrip as a real commercial travel platform ready for production
deployment.

If the response exceeds the context limit, continue automatically in
logical implementation batches while preserving architecture and
consistency.
