# ViaTrip

Premium pilgrimage-tour platform for India's most sacred cities — Varanasi, Ayodhya, Prayagraj, Mathura and Vrindavan (extensible to Kedarnath, Badrinath, Haridwar, Rishikesh, Ujjain, Dwarka, Somnath, Tirupati, Vaishno Devi, Jagannath Puri and more).

## Repository layout

```
Viatrip/
├── client/    React + Vite + Tailwind v4 · public site + admin panel
├── server/    Node + Express + MongoDB · REST API + Razorpay
└── README.md  (you are here)
```

Everything else lives inside those two folders — no scattered top-level configs.

---

## Tech stack

| Layer     | Choices |
|-----------|---------|
| Frontend  | React 19, Vite 8, React Router 7, Tailwind CSS 4, Framer Motion, Axios, React Icons |
| Backend   | Node 18+, Express 4, Mongoose 8, JWT, Bcrypt, Multer, Cloudinary, Razorpay, Nodemailer, Joi |
| Security  | Helmet, CORS (credentialed), express-rate-limit (tiered), httpOnly refresh cookie |
| Hosting   | Vercel (client), Render (server), MongoDB Atlas (data), Cloudinary (media) |

---

## Local development

### Prerequisites

- Node.js 18.17+
- npm 9+
- A MongoDB Atlas cluster (or a local `mongod`)

### One-time setup

```bash
git clone <your-repo>
cd Viatrip

# --- Server ---
cd server
cp .env.example .env         # fill in the values you have (see below)
npm install
npm run seed                 # populates destinations, packages and an admin user

# --- Client ---
cd ../client
cp .env.example .env         # points to http://localhost:5000/api/v1 by default
npm install
```

### Run

```bash
# Terminal 1 — API
cd server && npm run dev     # http://localhost:5000

# Terminal 2 — Web
cd client && npm run dev     # http://localhost:5173
```

### Seed credentials

After `npm run seed`, sign in at [http://localhost:5173/login](http://localhost:5173/login) with:

- **Email:** `admin@viatrip.in`
- **Password:** `ChangeMe@123`

Then visit [/admin](http://localhost:5173/admin).

---

## Environment variables

### Required at minimum

Only these three block a production boot:

- `MONGO_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`

Everything else fails gracefully — SMTP falls back to logging, Cloudinary falls back to local disk, Razorpay throws a friendly 500 if a payment endpoint is hit before it's configured.

### Full reference

See [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example).

### AI trip planner (optional)

Set `GEMINI_API_KEY` (free key from Google AI Studio) on the server to enable the "Yatra Guide" chat widget. Without it the widget stays hidden. See [AI_ASSISTANT_GUIDE.md](AI_ASSISTANT_GUIDE.md).

---

## Deployment

### Frontend → Vercel

1. Import this repo on Vercel.
2. Set **Root Directory** to `client`.
3. Environment variables:
   - `VITE_API_URL` = your Render API URL + `/api/v1` (e.g. `https://viatrip-api.onrender.com/api/v1`)
4. That's it — [client/vercel.json](client/vercel.json) already handles the SPA fallback and long-cache headers on `/assets/*`.

### Backend → Render

Two options:

**A. Blueprint (recommended)** — Import the repo on Render as a Blueprint. It reads [server/render.yaml](server/render.yaml) and creates the service. Fill in the secret env vars via the dashboard.

**B. Manual** — New Web Service → root dir `server` → build `npm ci`, start `node src/server.js`, health check `/api/v1/health`.

After the API is live, set `CLIENT_URL` to your Vercel domain and update `VITE_API_URL` on Vercel to match. Both need to be set for cookie-based auth to work across origins.

### Database → MongoDB Atlas

Free tier is fine to start. Whitelist Render's outbound IPs (or `0.0.0.0/0` for a first cut). Copy the connection string into `MONGO_URI`.

### Payments → Razorpay

Create a Razorpay account, generate a Key ID + Secret pair (Test mode first), set them on the server. The frontend automatically picks up `keyId` from the booking API response — no client-side env var needed.

### Media → Cloudinary

Create a free Cloudinary account, put the three values into the server env. Admin image uploads route through `/api/v1/uploads/image` and receive back the hosted URL; the local `uploads/` folder is only used as a staging step and immediately cleaned up.

---

## Content is data-driven

Every marketing string lives in one of these files. No copy is hard-coded inside components:

| File | What it controls |
|------|------------------|
| `client/src/config/site.js`      | Company name, contact info, socials, legal |
| `client/src/constants/theme.js`  | Design tokens (mirrored in `index.css` under `@theme`) |
| `client/src/constants/navigation.js` | Navbar links + CTAs |
| `client/src/data/hero.js`        | Hero copy, CTA labels, stats, search options |
| `client/src/data/destinations.js`| 5 sacred cities + all detail-page fields |
| `client/src/data/packages.js`    | Curated packages with full itinerary/hotels/inclusions |
| `client/src/data/testimonials.js`| Rotating pilgrim quotes |
| `client/src/data/gallery.js`     | Home-page gallery mosaic |
| `client/src/data/whyChooseUs.js` | Trust pillars |
| `client/src/data/process.js`     | 4-step "How it works" |
| `client/src/data/faq.js`         | Landing FAQ |
| `client/src/data/footer.js`      | Footer link columns |
| `client/src/data/about.js`       | About page copy, values, team |

Once admins CRUD destinations & packages in the admin panel, the server becomes the source of truth for those two — the client data files remain the fallback / seed source for [server/src/scripts/seed.js](server/src/scripts/seed.js).

## Images are centralized

Every image import routes through [client/src/assets/images/index.js](client/src/assets/images/index.js). To swap artwork:

1. Drop your file into the matching folder (e.g. `assets/images/destinations/varanasi.jpg`).
2. Uncomment its import at the top of the manifest.

The whole site updates — nothing else to touch.

---

## API surface

See [server/README.md](server/README.md) for the full route table.

## Contributing

1. Branch off `main`.
2. `npm run build` (client) and `npm run dev` (server) must pass before opening a PR.
3. Keep the two-folder layout — anything that isn't client-code or server-code doesn't belong in a top-level folder.

---

Built with devotion. ॐ
