# OTP / Email Setup Guide

OTP login is already built (`server/src/services/otpService.js`,
`emailService.js`). Right now it **works** — but with no email provider
configured, it just prints the code to the server logs instead of emailing it.
Add SMTP to send real emails. **No code changes needed.**

## Current behaviour (no setup)
- A user picks **Email OTP** on `/login` → a 6-digit code is generated.
- Because SMTP isn't set, the code is written to Render's logs:
  ```
  [email:mock] → you@example.com | Your ViaTrip verification code: 483920
  ```
- Fine for testing; not usable for real customers.

## Send real OTP emails (Gmail — free, 5 minutes)

### 1. Prepare a Gmail account
1. Use (or create) a Gmail account for the business.
2. Enable **2-Step Verification**: Google Account → **Security** → 2-Step Verification → turn on.

### 2. Create an App Password
1. Google Account → **Security** → **App passwords** (appears only after 2-Step is on).
2. App: "Mail", Device: "Other" → name it "ViaTrip".
3. Google shows a **16-character password** — copy it (spaces don't matter).

### 3. Add SMTP env vars on Render
[dashboard.render.com](https://dashboard.render.com) → your service → **Environment** → add:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=youraddress@gmail.com
SMTP_PASS=the16characterapppassword
SMTP_FROM="ViaTrip <youraddress@gmail.com>"
```
**Save** → Render redeploys (~2 min).

### 4. Test
1. On the live site: `/login` → **Email OTP** tab → enter your email → **Send verification code**.
2. Check that inbox — the 6-digit code should arrive within seconds.
3. Enter it → you're logged in.

## What OTP email is used for
- **Email OTP login** (passwordless sign-in).
- The same email service also powers future notifications (booking confirmations, guide approval, etc.) as those batches land.

## Mobile / SMS OTP (not built yet)
The current OTP is **email only**. To add phone/SMS OTP you need an SMS gateway
account (e.g. **MSG91** or **Twilio**) and their API key. That's a separate
integration — ask and it can be wired in as its own batch.

## Production email tips
- Gmail is fine for low volume (a few hundred emails/day). For higher volume or
  better deliverability, use a transactional provider (**Brevo**, **Resend**,
  **SendGrid**) — same env vars, just different `SMTP_HOST`/credentials.
- Set `SMTP_FROM` to a name customers recognise so emails don't look like spam.

## Troubleshooting
- **Code still only in logs** → SMTP env vars not set, or not redeployed.
- **"Invalid login" in Render logs** → you used your normal Gmail password instead of the **App Password**, or 2-Step Verification isn't enabled.
- **Emails go to spam** → set a proper `SMTP_FROM`, or move to a transactional provider.
