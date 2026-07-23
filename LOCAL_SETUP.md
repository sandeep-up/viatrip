# ViaTrip — Running Locally (Windows) + Roles & Content Guide

This guide gets ViaTrip running on your own computer (no hosting), explains
**who can log in and how**, and shows you how to **upload images / gallery** and
**change website content** — all from the admin panel.

---

## The four roles

The app now has **four roles**, each with its own home screen:

| Role | Who it is | Where they log in / land | What they can do |
|---|---|---|---|
| `user` | Customer / pilgrim | `/dashboard` | Browse, book trips, leave reviews after a completed booking, apply to become a guide |
| `guide` | Approved tour guide | `/guide` | See the bookings assigned to them — which customers to attend, dates, contact details |
| `manager` | Website Manager | `/admin` | Manage **content**: packages, destinations, gallery, FAQs, site content, reviews, bookings (view + status). **Cannot** manage users or approve guides |
| `admin` | Owner / super-admin | `/admin` | Everything a manager can, **plus** Users, and approving/rejecting Guide applications |

**Seeded staff accounts** (after `npm run seed`), password `ChangeMe@123` for both:
- Admin → `admin@viatrip.in`
- Manager → `manager@viatrip.in`

Guides are **not** seeded — a guide is created through the application flow (a
`user` applies → an `admin` approves → that user becomes a `guide`). See
Part 4 and Part 8 below.

---

## Part 1 — Install the prerequisites (one time)

1. **Node.js 18+** — download the LTS from [nodejs.org](https://nodejs.org). Verify:
   ```powershell
   node -v
   npm -v
   ```

2. **MongoDB** — pick ONE:

   **Option A — MongoDB running on your PC (fully local, no internet):**
   - Install **MongoDB Community Server**: [mongodb.com/try/download/community](https://www.mongodb.com/try/download/community). During setup, keep "Install as a Windows Service" checked — it then runs automatically in the background.
   - (Optional but handy) Install **MongoDB Compass** — a visual database viewer, bundled with the installer.
   - Your connection string will be: `mongodb://127.0.0.1:27017/viatrip`

   **Option B — MongoDB Atlas (free cloud DB, needs internet, zero install):**
   - Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas), add a database user, allow network access from `0.0.0.0/0`, and copy the connection string. It looks like `mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/viatrip`.

Either works. Option A is the most "local".

---

## Part 2 — Configure and start the SERVER (backend)

Open a terminal in the project and run:

```powershell
cd server
copy .env.example .env
```

Open `server\.env` and set at minimum these three lines (leave the rest as-is):

```
MONGO_URI=mongodb://127.0.0.1:27017/viatrip      # or your Atlas string
JWT_ACCESS_SECRET=any-long-random-text-here
JWT_REFRESH_SECRET=another-long-random-text-here
```

> SMTP, Cloudinary and Razorpay can stay blank for local use — the app degrades
> gracefully (see the notes at the end). Image uploads still work locally
> without Cloudinary.

Now install, seed the database, and run:

```powershell
npm install
npm run seed      # creates destinations, packages, FAQs, site content, and the admin account
npm run dev       # starts the API on http://localhost:5000
```

Leave this terminal running. You should see `API listening on http://localhost:5000`.

The `npm run seed` step prints:
```
[seed] Admin created → admin@viatrip.in / ChangeMe@123
```
That's your admin login. **Run seed only once** (running it again wipes and
re-inserts destinations/packages, but keeps your admin).

---

## Part 3 — Configure and start the CLIENT (frontend)

Open a **second** terminal:

```powershell
cd client
copy .env.example .env
npm install
npm run dev       # starts the website on http://localhost:5173
```

Open **http://localhost:5173** in your browser. The site is live locally.

> The client `.env` already points to `http://localhost:5000/api/v1`, so the two
> talk to each other automatically.

---

## Part 4 — How to log in as each role

### 🔑 Log in as ADMIN (the "Website Manager")

1. Go to **http://localhost:5173/login**
2. Keep the **"Email + Password"** tab.
3. Email: `admin@viatrip.in`  ·  Password: `ChangeMe@123`
4. Click **Sign in**.
5. Now go to **http://localhost:5173/admin** — the full management panel.

The navbar will also show a **Dashboard** link once you're signed in; the admin
panel lives at `/admin`.

### 👤 Log in as a USER (customer)

Two ways:

**A. Email + password (simplest):**
1. Go to **http://localhost:5173/register**
2. Fill name, email, password → **Create account**. You're now logged in as a normal user and land on `/dashboard`.

**B. Email OTP (no password):**
1. On the login page, choose the **"Email OTP"** tab, enter any email, click **Send verification code**.
2. Because email/SMTP isn't configured locally, the 6-digit code is **printed in the SERVER terminal** (the one running `npm run dev` in `server`). Look for a line like:
   ```
   [email:mock] → you@example.com | Your ViaTrip verification code: 483920
   ```
3. Type that code on the site to finish logging in. (First-time OTP users are created automatically as a normal `user`.)

### 🧑‍💼 Log in as the MANAGER (Website Manager)

1. Go to **http://localhost:5173/login** → Email + Password tab.
2. Email: `manager@viatrip.in` · Password: `ChangeMe@123` → **Sign in**.
3. You land on **/admin**. The sidebar shows content tools (Packages, Destinations, Gallery, FAQs, Site Content, Reviews, Bookings, Inbox) but **not** Users or Guides — those are admin-only.

### 🧭 Log in as a GUIDE

A guide account only exists after approval. The full flow:

1. **Apply** — as a normal `user` (register first), open **http://localhost:5173/become-a-guide** (also linked from the user dashboard). Fill in name, phone, **Aadhaar number**, city, experience, languages, and optionally upload your photo + Aadhaar scan. Submit.
2. **Approve** — log in as **admin** → `/admin/guides` → find the pending application → **Approve as guide**. (This promotes that user to the `guide` role.)
3. **Log in as the guide** — that person logs out and back in; they now land on **/guide**, the guide dashboard, showing bookings assigned to them.

### Assigning a guide to a booking

As **admin or manager** → `/admin/bookings` → each row has a **Guide** dropdown.
Pick a guide to assign them; they'll then see that booking on their `/guide`
dashboard with the customer's contact details.

### Making a SECOND admin or manager (promoting a user)

There's no button for this (on purpose — admin power is sensitive). To turn an
existing user into an admin, edit the database directly:

**Using MongoDB Compass (visual):**
1. Open Compass → connect to `mongodb://127.0.0.1:27017`.
2. Open database **viatrip** → collection **users**.
3. Find the person's document (search by their email).
4. Change the field `role` from `"user"` to `"admin"` → **Update**.
5. They log out and back in — they now have admin access.

Set `role` to `"admin"`, `"manager"`, `"guide"`, or `"user"`.

**Using the shell (`mongosh`):**
```javascript
use viatrip
db.users.updateOne({ email: "someone@example.com" }, { $set: { role: "manager" } })
```

---

## Part 5 — How to change WEBSITE CONTENT as the admin/manager

Everything below happens at **/admin** — no code, no restart, changes are live
on the public site immediately (just refresh the public page).

### Edit company info, hero, stats, footer, contact, socials

1. `/admin` → sidebar → **Site Content**.
2. You'll see grouped sections: **Brand, Hero, Statistics, Contact, Socials, Footer, Legal**.
3. Change any field — e.g. under **Contact** set your real phone, email, address, WhatsApp, office hours, Google Maps embed URL.
4. Under **Brand** you can upload your **Logo** and **Favicon**.
5. Under **Hero** upload your hero background image and edit the big headline / subtitle / buttons.
6. Click **Save all changes**. Refresh the public homepage to see it.

> The **Statistics**, **Footer columns**, and **Hero search options** use a small
> JSON box (because they're lists). Keep the same shape shown and just change the
> text inside the quotes — a red "invalid JSON" note appears if a bracket/comma
> is off.

### Add / edit / delete PACKAGES

1. `/admin` → **Packages**.
2. **New package** to create, or **Edit** on an existing one.
3. Set title, slug, price, discount (original price), duration, upload the package image, tick **Featured** to show it on the homepage, and use the JSON boxes for itinerary/inclusions/etc.
4. **Archive** hides a package from the site.

### Add / edit / delete DESTINATIONS

1. `/admin` → **Destinations**.
2. Same New / Edit / Archive flow — name, state, tagline, upload the destination image, temples, places to visit, tips, best time to visit, Google Maps URL.

### Manage FAQs

1. `/admin` → **FAQs**.
2. Type a question + answer + order number → **Add FAQ**.
3. Edit any field inline (click into it and click away to save), toggle **Visible**, or delete.

---

## Part 6 — How to upload IMAGES and the GALLERY

### Where uploaded images go

- **Without Cloudinary (default local setup):** the file is saved into
  `server/uploads/` and served at `http://localhost:5000/uploads/...`. This now
  works out of the box locally — the URL is stored in MongoDB automatically.
- **With Cloudinary (optional):** fill `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET` in `server\.env` and restart the server. Uploads then go
  to the cloud and you get a permanent CDN URL. Recommended before you ever deploy.

Either way, **you never touch code** — you upload in the admin panel and the URL
is saved for you.

### Upload the Gallery images

1. `/admin` → **Gallery**.
2. In **"Add a new image"**, click **Upload image** and pick a file. Wait for it to finish (the thumbnail appears).
3. Add a **Caption**, an **Album** name (e.g. "Varanasi"), and an **Order** number (lower = shown first).
4. Click **Add to gallery**.
5. The image now shows on the public **/gallery** page and, if it's one of the first six, in the homepage gallery section.
6. For existing images you can edit the caption/album/order inline, toggle **Visible on site**, or delete (the trash icon).

### Upload a package / destination / hero / logo image

Same **Upload image** button appears inside:
- **Site Content** → Brand (logo, favicon) and Hero (background)
- **Packages** → the package's hero image
- **Destinations** → the destination's hero image

Upload → it saves the URL → **Save** the form. Done.

### Image tips

- Use JPG/PNG/WebP, under ~5 MB each (that's the upload limit).
- Compress big photos first at [tinypng.com](https://tinypng.com) so pages load fast.

---

## Part 7 — The review flow (why ratings are "automatic")

Ratings and review counts are **calculated from real approved reviews**, so to
see one appear:

1. As a **user**, book a package (Razorpay test mode, or just create the booking).
2. As **admin** → **Bookings**, change that booking's **Status** dropdown to **completed**.
3. Back as that **user**, you can now submit a review for that package.
4. As **admin** → **Reviews**, click **Approve**. Tick **Feature in testimonials** to show it on the homepage.
5. The package's ⭐ rating and "(N reviews)" update automatically — no code, no hardcoding.

---

## Everyday start-up (after the one-time setup)

You only seed once. From then on, each time you want to work locally:

```powershell
# Terminal 1
cd server
npm run dev

# Terminal 2
cd client
npm run dev
```

Then open http://localhost:5173.

---

## Troubleshooting

- **"Cannot connect / MongoServerError" in the server terminal** → MongoDB isn't running. Start the MongoDB Windows service (Option A), or check your Atlas string and that your IP is allowed (Option B).
- **Admin login says "Incorrect email or password"** → you haven't run `npm run seed`, or you're on the wrong tab. Use the **Email + Password** tab with `admin@viatrip.in` / `ChangeMe@123`.
- **The homepage destinations/packages/gallery are empty** → the backend isn't running, or you haven't seeded. Start the server and run `npm run seed`.
- **An uploaded image doesn't show** → make sure the **server** is still running (local images are served from it at port 5000). If you plan to deploy, set up Cloudinary so images live in the cloud instead.
- **I changed content but don't see it** → hard-refresh the public page with `Ctrl+Shift+R`.
- **Change the admin password** → there's no UI for it yet; update it in Compass/`mongosh`, or ask me to add a "change password" screen.
