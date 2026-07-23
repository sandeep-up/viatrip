# ViaTrip — Go Live (Complete Deployment Guide)

This takes you from "code on my laptop" to a **real website your client can open
with a link**, and shows how to **manage and update it later**. Follow it top to
bottom. Every step is small. You do not need to be a DevOps expert.

---

## 1. The plan (read this once)

Your app has **three separate pieces**. They must each live somewhere online:

```
                    ┌─────────────────────────────┐
  Visitor's         │  FRONTEND (the website)     │
  browser  ───────▶ │  React app → Vercel (free)  │
                    └──────────────┬──────────────┘
                                   │ calls the API
                                   ▼
                    ┌─────────────────────────────┐
                    │  BACKEND (the API)          │
                    │  Node/Express → Render      │
                    └───┬───────────────┬─────────┘
                        │               │
              ┌─────────▼───┐   ┌───────▼─────────┐
              │ MongoDB Atlas│   │ Cloudinary      │
              │ (database)   │   │ (image storage) │
              └──────────────┘   └─────────────────┘

  DOMAIN (yourbrand.com) is bought on HOSTINGER and pointed at Vercel + Render.
```

**Why this split?** A React site is just static files (fast + free on Vercel).
A Node API must run as a live server (Render does this well and connects to your
GitHub so updates auto-deploy). MongoDB Atlas and Cloudinary are the standard
managed services for data and images. **Hostinger's job here is the domain
name** — it's the cleanest way to use Hostinger with a MERN app. (If you truly
want *everything* physically on Hostinger, see [Appendix B](#appendix-b--all-on-hostinger-vps) — it's a VPS and more work.)

**Cost:** everything below can start on **free tiers**. The only thing to
consider paying for early is Render's $7/mo plan (see the note in Part 6).

**Accounts you'll create** (all free to sign up): GitHub, MongoDB Atlas,
Cloudinary, Render, Vercel, Hostinger (domain). Optional: Razorpay (payments),
a Gmail account (emails).

> ⏱️ First time through takes about 60–90 minutes. Keep a notes file open —
> you'll copy several "keys" and "URLs" between services.

---

## 2. Put your code on GitHub (one time)

Render and Vercel deploy **from GitHub**, so your project needs to live there.

1. Create a free account at [github.com](https://github.com).
2. Create a new **private** repository called `viatrip` (don't add a README — you already have files).
3. In a terminal in your project root (`Viatrip/`), run:

   ```powershell
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/viatrip.git
   git push -u origin main
   ```

   (GitHub will show you the exact `remote add` line after you create the repo — use that.)

4. ✅ **Check:** refresh the GitHub page — you should see your `client/` and `server/` folders. **Confirm your `.env` files are NOT there** (they're gitignored — never upload secrets).

> From now on, every time you `git push`, Render and Vercel will automatically
> rebuild and redeploy. That's your update mechanism (Part 11).

---

## 3. Database — MongoDB Atlas

1. Sign up at [mongodb.com/atlas](https://www.mongodb.com/atlas) → **Create** a free **M0** cluster (pick a region near your users, e.g. Mumbai).
2. **Database Access** (left menu) → **Add New Database User**:
   - Username: `viatrip` · Password: click **Autogenerate** and **save it** in your notes.
   - Built-in Role: **Read and write to any database**. → **Add User**.
3. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`) → Confirm. *(Render's IPs change; this is the simple option. You can tighten later.)*
4. **Database** → **Connect** → **Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://viatrip:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. In that string, replace `<password>` with your saved password, and add the database name `viatrip` right before the `?`:
   ```
   mongodb+srv://viatrip:YOURPASS@cluster0.xxxxx.mongodb.net/viatrip?retryWrites=true&w=majority
   ```
6. **Save this final string** in your notes as `MONGO_URI`. ✅

---

## 4. Images — Cloudinary (required for production)

> **Important:** on Render's free tier the server's disk is wiped on every
> restart/redeploy. So uploaded images MUST go to Cloudinary or they'll vanish.
> Set this up now — it's free.

1. Sign up at [cloudinary.com](https://cloudinary.com).
2. On the **Dashboard**, copy these three values into your notes:
   - **Cloud Name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET` (click to reveal)
3. ✅ Done. That's it.

---

## 5. (Optional) Payments & Email

Skip these for a first launch — the site works without them (payment buttons
error politely; OTP emails print to the server log). Add them when ready.

**Razorpay (to take real payments):**
1. Sign up at [razorpay.com](https://razorpay.com), complete KYC for **Live** mode.
2. **Settings → API Keys → Generate Live Key**. Save `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
   *(Use **Test** keys first if you just want to try the flow.)*

**Email (Gmail as SMTP, for OTP + notifications):**
1. On a Gmail account, enable **2-Step Verification**.
2. Create an **App Password** (Google Account → Security → App passwords). Save the 16-character code.
3. You'll use: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=youraddress@gmail.com`, `SMTP_PASS=the16charcode`, `SMTP_FROM="ViaTrip <youraddress@gmail.com>"`.

---

## 6. Deploy the BACKEND to Render

1. Sign up at [render.com](https://render.com) with your **GitHub** account (easiest — it links automatically).
2. **New +** → **Web Service** → connect your `viatrip` repo.
3. Fill in the settings:
   - **Name:** `viatrip-api` (your API URL becomes `https://viatrip-api.onrender.com`)
   - **Root Directory:** `server`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node src/server.js`
   - **Instance Type:** Free (see note below)
4. Scroll to **Environment Variables** → **Add** each of these (from your notes):

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | your Atlas string from Part 3 |
   | `JWT_ACCESS_SECRET` | any long random text (mash your keyboard) |
   | `JWT_REFRESH_SECRET` | a *different* long random text |
   | `CLOUDINARY_CLOUD_NAME` | from Part 4 |
   | `CLOUDINARY_API_KEY` | from Part 4 |
   | `CLOUDINARY_API_SECRET` | from Part 4 |
   | `CLIENT_URL` | leave as `http://localhost:5173` **for now** — you'll fix it in Part 8 |

   Add the Razorpay/SMTP ones too if you set them up in Part 5.

5. Click **Create Web Service**. Wait for the log to say **"Live"** (~2–3 min).
6. Copy your backend URL (top of the page), e.g. `https://viatrip-api.onrender.com`. **Save it.**
7. ✅ **Check:** open `https://viatrip-api.onrender.com/api/v1/health` in your browser — you should see `{"success":true,...}`.

> 💤 **Free tier note:** Render's free service **sleeps after 15 min of no
> traffic**, so the first visit after idle takes ~50 seconds to wake. Fine for
> testing. For a client-facing site, upgrade this one service to the **Starter
> ($7/mo)** plan so it's always instant. (Settings → Instance Type.)

### Seed the database (one time)

Your database is empty. Fill it with the starter content + admin account:

1. On your Render service page → **Shell** tab (opens a terminal on the server).
2. Run:
   ```bash
   npm run seed
   ```
3. Watch for `Admin created → admin@viatrip.in / ChangeMe@123` and `Manager created → manager@viatrip.in`.
4. ✅ Done. (No Shell tab on free plan? Instead, run it from your PC once: in `server/.env` temporarily set `MONGO_URI` to your Atlas string, run `npm run seed`, then revert.)

---

## 7. Deploy the FRONTEND to Vercel

1. Sign up at [vercel.com](https://vercel.com) with your **GitHub** account.
2. **Add New… → Project** → import your `viatrip` repo.
3. Configure:
   - **Root Directory:** click **Edit** → select `client`.
   - Framework Preset: **Vite** (auto-detected).
   - Build/Output settings: leave as default (`client/vercel.json` handles the rest).
4. Expand **Environment Variables** and add:
   | Key | Value |
   |---|---|
   | `VITE_API_URL` | your Render URL + `/api/v1`, e.g. `https://viatrip-api.onrender.com/api/v1` |
5. Click **Deploy**. Wait ~1 minute.
6. Vercel gives you a URL like `https://viatrip.vercel.app`. **Save it.** ✅

---

## 8. Connect the two (this makes login work)

Right now the backend still trusts `localhost`, so logins from the live site
would be blocked. Fix it:

1. Back on **Render** → your service → **Environment** → edit **`CLIENT_URL`** to your Vercel URL:
   ```
   https://viatrip.vercel.app
   ```
   (No trailing slash. If you later add a custom domain, list both, comma-separated: `https://viatrip.vercel.app,https://yourbrand.com`)
2. **Save** → Render redeploys automatically (~2 min).
3. ✅ **Check:** open your Vercel URL, go to `/login`, sign in with `admin@viatrip.in` / `ChangeMe@123`. If it logs you in and `/admin` loads, the two halves are talking. 🎉

> **You now have a working live website.** The next parts are the custom domain
> and handover polish.

---

## 9. Custom domain from Hostinger

This turns `viatrip.vercel.app` into `yourbrand.com`.

### 9a. Buy the domain
1. On [hostinger.com](https://www.hostinger.com) → **Domains** → search and buy `yourbrand.com`.

### 9b. Point the main site (yourbrand.com) at Vercel
1. In **Vercel** → your project → **Settings → Domains** → add `yourbrand.com` and `www.yourbrand.com`. Vercel shows you the DNS records it needs (an **A record** and/or a **CNAME**).
2. In **Hostinger** → **Domains → your domain → DNS / Nameservers → Manage DNS Records**. Add exactly what Vercel showed you:
   - Typically: **A record** `@` → `76.76.21.21` (Vercel's IP — use whatever Vercel displays), and **CNAME** `www` → `cname.vercel-dns.com`.
3. Wait for DNS to propagate (minutes to a couple of hours). Vercel's Domains page turns **green/Valid** when ready. It also issues HTTPS automatically.

### 9c. (Recommended) Give the API a subdomain
So your API is `api.yourbrand.com` instead of the render.com URL:
1. In **Render** → service → **Settings → Custom Domains** → add `api.yourbrand.com`. Render shows a **CNAME target**.
2. In **Hostinger DNS**, add **CNAME** `api` → the target Render gave you.
3. Wait for Render to mark it verified (HTTPS auto-issued).

### 9d. Update the two env vars to the real domains
1. **Vercel** → `VITE_API_URL` = `https://api.yourbrand.com/api/v1` → redeploy.
2. **Render** → `CLIENT_URL` = `https://yourbrand.com,https://www.yourbrand.com` → it redeploys.
3. ✅ **Check:** open `https://yourbrand.com`, log in, load `/admin`. Done.

---

## 10. Final launch checklist

Open your live site and confirm:

- [ ] Homepage loads with hero, destinations, packages, gallery.
- [ ] `/login` → admin login works → `/admin` opens.
- [ ] In **/admin → Site Content**, change the phone number, **Save**, refresh the public site → it updates.
- [ ] In **/admin → Gallery**, upload an image → it appears (this confirms Cloudinary works).
- [ ] Register a test **user** → book a package (Razorpay test) → as admin mark it **completed** → user leaves a review → admin approves → rating updates.
- [ ] **Change the admin password.** Right now it's the public default `ChangeMe@123`. Until there's a password-change screen, do it in MongoDB (Atlas → Browse Collections → `users` → your admin doc), or ask me to add a change-password page.

---

## 11. Hand it to your client

Give your client:
- **The website link:** `https://yourbrand.com`
- **Their admin login** (create one for them): register them as a user, then in Atlas set that user's `role` to `admin` (or `manager` if they should only manage content, not users/guides). See [LOCAL_SETUP.md](LOCAL_SETUP.md) → "promoting a user".
- Point them to the **Admin panel** (`/admin`) for day-to-day content changes — they never touch code.

---

## 12. Managing & updating later (important)

### Changing website content — no code, no deploy
You and your client do this in the **admin panel** at `/admin`:
Site Content (hero, phone, footer, socials), Packages, Destinations, Gallery,
FAQs, Reviews, Bookings, Guides. Changes are live instantly. (Full walkthrough
in [LOCAL_SETUP.md](LOCAL_SETUP.md) and [CONTENT_GUIDE.md](CONTENT_GUIDE.md).)

### Changing the code (features, design, fixes)
1. Edit the code on your PC, test locally (`npm run dev`).
2. Commit and push:
   ```powershell
   git add .
   git commit -m "Describe your change"
   git push
   ```
3. **Vercel and Render auto-deploy** the new version in 1–3 minutes. Nothing else to do.

### Seeing logs / debugging
- **Render** → your service → **Logs** tab (backend errors).
- **Vercel** → your project → **Deployments** → click a deployment → **Logs** (build errors).

### Rolling back a bad update
- **Vercel** → Deployments → find the last good one → **⋯ → Promote to Production**.
- **Render** → **Deploys** tab → find a previous successful deploy → **Redeploy**.

### Backups
- **MongoDB Atlas** free tier keeps limited automatic snapshots; for a real
  business, enable Atlas **Backup** (small cost) so bookings/reviews are safe.

---

## 13. Costs summary

| Service | Free tier | When to pay |
|---|---|---|
| Vercel (frontend) | Generous, fine for production | Only at high traffic |
| Render (backend) | Works but sleeps when idle | **$7/mo** to keep it always-on (recommended for clients) |
| MongoDB Atlas | 512 MB free | When data grows / you want backups |
| Cloudinary | 25 GB free | Lots of images/video |
| Hostinger | Domain ~₹800–1200/yr | — |
| Razorpay | No monthly fee | Per-transaction % only |

**Realistic monthly cost to run this properly for a client: ~$7 (Render) + the
domain.** Everything else stays free for a long time.

---

## Appendix A — Common problems

- **Login works locally but not on the live site** → `CLIENT_URL` on Render doesn't exactly match your frontend URL (check for `https`, no trailing slash, and include both root + www). Redeploy after fixing.
- **First page load is very slow, then fine** → Render free tier woke from sleep. Upgrade to Starter ($7) to remove cold starts.
- **Uploaded images disappear after a while** → Cloudinary isn't configured on Render; add the three `CLOUDINARY_*` env vars.
- **"Network Error" everywhere on the live site** → `VITE_API_URL` on Vercel is wrong or missing `/api/v1`. Fix and redeploy.
- **Custom domain stuck "invalid"** → DNS hasn't propagated yet (wait) or the record doesn't match exactly what Vercel/Render asked for.
- **Payments fail** → Razorpay keys missing or still in Test mode while you're using a live checkout.

---

## Appendix B — All on Hostinger (VPS)

If you specifically want the backend and database physically on Hostinger
instead of Render/Atlas, you need a **Hostinger VPS** (not shared hosting —
shared hosting can't run a persistent Node server well). Outline:

1. Buy a **VPS plan** (KVM 1 is enough to start). Choose Ubuntu.
2. SSH in. Install Node 18+, and either MongoDB locally **or** still use Atlas (recommended even here).
3. `git clone` your repo, `cd server`, `npm install`, create `.env`, run `npm run seed`.
4. Run the API with **PM2** (`npm i -g pm2`, `pm2 start src/server.js --name viatrip-api`, `pm2 save`, `pm2 startup`) so it stays alive and restarts on reboot.
5. Install **Nginx** as a reverse proxy → forward `api.yourbrand.com` to `localhost:5000`, and serve the built `client/dist` for `yourbrand.com`.
6. Install **Certbot** for free HTTPS (`certbot --nginx`).
7. Point Hostinger DNS records to your VPS IP.

This gives full control but you become responsible for security updates,
uptime, and backups. For most people the managed path (Parts 1–9) is easier to
run and cheaper to start. Tell me if you want the full VPS walkthrough expanded
with exact commands.
