# Google Sign-In Setup Guide

"Continue with Google" is already built (`server/src/services/authService.js`,
`client/src/components/auth/GoogleSignInButton.jsx`). The button **only appears
once you add a Google Client ID** — until then the site works normally without it.

## 1. Create a Google OAuth Client ID

1. Go to [console.cloud.google.com](https://console.cloud.google.com/).
2. Create (or pick) a project.
3. **APIs & Services → OAuth consent screen**:
   - User type: **External** → Create.
   - App name: `ViaTrip`, support email, developer email → Save.
   - Publish the app (or add your test emails under "Test users" while in testing).
4. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins** — add your frontend URLs (no path):
     ```
     https://viatrip-theta.vercel.app
     http://localhost:5173
     ```
     (Add your custom domain too when you have one.)
   - You do **not** need a redirect URI — the button uses Google Identity Services (popup/one-tap).
   - Create → copy the **Client ID** (looks like `xxxxxx.apps.googleusercontent.com`).

## 2. Add it to the backend (Render)

1. [dashboard.render.com](https://dashboard.render.com) → your service → **Environment**.
2. Add:
   ```
   GOOGLE_CLIENT_ID=xxxxxx.apps.googleusercontent.com
   ```
3. **Save** → Render redeploys.

That's it — the frontend fetches the client ID from the backend automatically
(`GET /auth/google/config`), so there's **nothing to set on Vercel**.

## 3. Test

1. Open `/login` or `/register` on the live site.
2. A **"Continue with Google"** button now appears below the form.
3. Click it → pick your Google account → you're signed in.
   - First time: an account is created automatically, with the email already **verified** (Google verifies it), so the user can book immediately.

## How it works
- The button gets a signed Google **ID token** in the browser.
- The backend verifies that token with Google (`google-auth-library`) — so it can't be faked.
- It finds or creates the user by Google ID / email, marks the email verified, and issues the normal ViaTrip session.

## Troubleshooting
- **Button doesn't appear** → `GOOGLE_CLIENT_ID` isn't set on Render, or not redeployed.
- **"origin not allowed" / popup closes instantly** → your site URL isn't in **Authorized JavaScript origins**. Add the exact origin (scheme + host, no trailing slash) and wait a few minutes.
- **"Could not verify your Google sign-in"** → the client ID on the server doesn't match the one that issued the token. Use the same client ID everywhere.
