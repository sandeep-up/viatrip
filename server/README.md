# ViaTrip — Server

Express + MongoDB backend for the ViaTrip pilgrimage platform.

## Quick start

```bash
cd server
cp .env.example .env    # fill in the required values
npm install
npm run seed            # populates destinations, packages and an admin user
npm run dev             # http://localhost:5000
```

## Environment

At minimum you need `MONGO_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`.
Every other block (SMTP, Cloudinary, Razorpay) fails gracefully in dev — the
corresponding features log or fall back until credentials are supplied.

## API surface (v1)

| Method | Path                              | Auth      | Purpose                                   |
|--------|-----------------------------------|-----------|-------------------------------------------|
| GET    | `/api/v1/health`                  | –         | Liveness ping                             |
| POST   | `/api/v1/auth/register`           | –         | Email + password signup                   |
| POST   | `/api/v1/auth/login`              | –         | Email + password login                    |
| POST   | `/api/v1/auth/otp/begin`          | –         | Send an email/phone OTP                   |
| POST   | `/api/v1/auth/otp/verify`         | –         | Complete OTP login (creates user if new)  |
| POST   | `/api/v1/auth/refresh`            | cookie    | Rotate access token                       |
| POST   | `/api/v1/auth/logout`             | bearer    | Invalidate all refresh tokens             |
| GET    | `/api/v1/auth/me`                 | bearer    | Current user                              |
| GET    | `/api/v1/users/me`                | bearer    | Profile                                   |
| PATCH  | `/api/v1/users/me`                | bearer    | Update profile                            |
| GET    | `/api/v1/destinations`            | –         | List active destinations                  |
| GET    | `/api/v1/destinations/:slug`      | –         | Destination + related packages            |
| GET    | `/api/v1/packages`                | –         | Filter/paginate packages                  |
| GET    | `/api/v1/packages/:slug`          | –         | Package detail                            |
| POST   | `/api/v1/bookings`                | bearer    | Create booking + Razorpay order           |
| POST   | `/api/v1/bookings/verify`         | bearer    | Verify payment signature, confirm booking |
| GET    | `/api/v1/bookings/mine`           | bearer    | User's bookings                           |
| POST   | `/api/v1/contact`                 | –         | Contact form                              |
| POST   | `/api/v1/newsletter`              | –         | Subscribe                                 |
| POST   | `/api/v1/uploads/image`           | admin     | Upload image → Cloudinary                 |

Admin CRUD lives under the same resource routes and requires `role=admin`.

## Layout

```
src/
  app.js              express app (middleware + routes)
  server.js           bootstrap: env → db → listen
  config/             env, db, cloudinary
  models/             mongoose schemas
  validators/         joi schemas per resource
  services/           reusable business logic (auth, otp, email, razorpay, upload)
  controllers/        thin, joi-validated request handlers
  middleware/         auth, validate, upload, error, notFound
  routes/             one router per resource, mounted in routes/index.js
  scripts/seed.js     seeds destinations, packages and admin user
utils/                shared helpers (ApiError, ApiResponse, jwt, cookies, asyncHandler)
uploads/              multer staging (gitignored)
```
