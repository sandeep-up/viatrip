# Razorpay Setup Guide

The payment code is already built (`server/src/services/razorpayService.js`,
`bookingController.js`, `client/src/utils/razorpay.js`). You only need to add
credentials — **no code changes**.

## 1. Create a Razorpay account
1. Sign up at [razorpay.com](https://razorpay.com).
2. Complete **KYC** (business details + bank account) — required before Live mode.
3. Start in **Test mode** (toggle at the top-left of the dashboard) so you can try it free.

## 2. Get your API keys
1. Dashboard → **Settings → API Keys** → **Generate Test Key**.
2. Copy both values (save them):
   - **Key ID** → looks like `rzp_test_xxxxxxxx`
   - **Key Secret** → shown only once

## 3. Add them to the backend (Render)
1. [dashboard.render.com](https://dashboard.render.com) → your **viatrip** service → **Environment**.
2. Add:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
   RAZORPAY_KEY_SECRET=your_secret
   ```
3. **Save** → Render auto-redeploys (~2 min).

That's it. The frontend automatically receives the Key ID from the booking API
(`keyId` in the order response) — you do NOT set a Razorpay key on Vercel.

## 4. Test a payment
1. On the live site: log in → open a package → **Book This Yatra** → complete the wizard → **Confirm & Pay**.
2. In the Razorpay popup, use a test card:
   - Card: `4111 1111 1111 1111`
   - Expiry: any future date · CVV: any 3 digits · OTP: `1234` (or as prompted)
3. On success you land on the confirmation page, and the booking shows **confirmed** in Admin → Bookings.

## 5. Go Live (when ready for real money)
1. In the Razorpay dashboard, switch to **Live mode** (needs approved KYC).
2. **Settings → API Keys → Generate Live Key** → you get `rzp_live_...` keys.
3. On Render, replace the two env vars with the live values → save → redeploy.
4. Do one small real transaction to confirm, then you're accepting live payments.

## How the flow works (for reference)
1. Customer confirms booking → backend creates a Razorpay **order** and a booking with status `pending_payment`.
2. Frontend opens Razorpay Checkout with that order.
3. On success, Razorpay returns a signature → backend **verifies the signature** (HMAC) → booking becomes `confirmed`.
4. A tampered/failed payment never confirms the booking.

## Notes
- **Amount is computed on the server** (price × passengers + configurable tax) — the client cannot change it.
- The **tax %** is set in **Admin → Site Content → Booking Rules** (default 5%), not hardcoded.
- Refunds/webhooks are a planned batch — for now refunds are done manually from the Razorpay dashboard.

## Troubleshooting
- **"Razorpay is not configured"** → the two env vars aren't set on Render, or you didn't redeploy.
- **Payment succeeds but booking stays pending** → signature mismatch; make sure Key ID and Secret are from the *same* mode (both Test or both Live).
