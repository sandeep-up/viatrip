# MASTER_IMPLEMENTATION_PROMPT_v2

## ViaTrip Production Master Specification

You are the Principal Software Architect responsible for improving an
existing production MERN travel platform called ViaTrip. This is a real
business, not a demo or portfolio.

### Key principles

-   Never rebuild the application.
-   Preserve existing architecture.
-   Production-ready code only.
-   No TODOs or placeholder logic.
-   Every business item must be configurable from the dashboard.
-   Friendly user-facing messages only.

## Roles

### Super Admin

Business owner. Manages admins and emergency system operations only.

### Admin

Admin is **not** the Website Manager.

Admin responsibilities: - Guide verification - Guide
approval/rejection - Suspend/unsuspend guide - Customer complaints -
Fraud monitoring - Reports - Refund approval (if enabled) -
Administrative user actions

Admin must NOT manage homepage, packages, SEO, hotels, banners or
website content.

### Website Manager

Website Manager controls the business website.

Everything visible on the website should be editable including: -
Homepage - Hero banners - Destinations - Packages - Pricing - Hotel
information - Hotel images - Room images - Pickup points - Slots -
Itineraries - Vehicles - Coupons - Offers - Blogs - FAQ - Reviews
moderation - Contact information - Footer - Navbar - Policies -
Gallery - SEO - OpenGraph - Meta tags - Email templates - SMS
templates - Notification templates

No developer should be required for normal website updates.

### Guide

Guide workflow: Pending -\> Approved -\> Suspended -\> Rejected

Collect Aadhaar, selfie with Aadhaar, profile photo, address, languages,
experience, optional certificates, vehicle details.

Show verification pending message. Suspension disables guide privileges
but not customer account.

### User

Cannot book until phone and email verification.

## Authentication

Implement: - Google Login - Email OTP - Mobile OTP - Forgot password -
Secure JWT - Refresh token rotation - Device/session management

Never show technical errors like 'token refresh failed'. Show meaningful
messages.

## Booking

Support: - Slots - Seat availability - Pickup points - Passenger
details - Emergency contact - Meal preference - Room preference -
Coupons - Voucher - Invoice - QR code - Prevent overbooking

## Package Details

Every package must include: - Gallery - Cover image - Intro - Day-wise
itinerary - Inclusions - Exclusions - Cancellation policy - FAQ -
Reviews - Ratings - Maps - Nearby attractions - Pickup points - Slots -
Remaining seats

Hotel section: - Hotel intro - Hotel gallery - Room gallery -
Amenities - Star rating - Meal plans - Maps - Nearby attractions - Room
categories

## Payments

Secure Razorpay with order creation, signature verification, webhooks,
refunds, audit logs and duplicate prevention.

Automatic refund after cancellation according to configurable
cancellation slabs.

## Customer Experience

Wishlist, recently viewed, compare packages, filters, smart search,
referral program, loyalty program, notifications, blogs, multilingual
readiness, support tickets.

## Analytics

Revenue, bookings, users, guides, refunds, cancellations, top
destinations, conversion.

## Security

Helmet, rate limiting, XSS, CSRF where appropriate, sanitization, Mongo
injection protection, audit logs, secure cookies, 2FA readiness.

## Documentation

Generate: - API.md - DATABASE.md - OTP_SETUP_GUIDE.md -
RAZORPAY_SETUP_GUIDE.md - GOOGLE_AUTH_SETUP.md -
WEBSITE_MANAGER_GUIDE.md - ADMIN_GUIDE.md - GUIDE_GUIDE.md -
USER_GUIDE.md - DEPLOYMENT.md - SECURITY.md

## Final

Treat ViaTrip as a commercial travel company. Continue automatically in
multiple implementation batches if required without skipping any
requirement.
