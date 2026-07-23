# ViaTrip — Content & Image Guide

> **📌 The site is now database-driven.** The recommended way to change content
> is the **admin panel** at `/admin` — no code, changes go live instantly. See
> **[LOCAL_SETUP.md](LOCAL_SETUP.md)** for how to run locally, log in as each
> role, and manage content/images through the dashboard.
>
> This file below documents the **fallback static data files** (used only when
> the backend is offline, and as the source the seed script loads from). Edit
> these if you prefer editing code, or to change the initial seed values.

Every piece of text, every image, every phone number lives in **one specific file**. This guide tells you exactly where.

**Golden rule:** never edit `.jsx` files (the components) to change wording. Always edit the matching `.js` data file in `client/src/data/` or `client/src/config/`. Save the file, and every page that uses it updates automatically.

---

## Quick reference — "I want to change X"

| I want to change… | Edit this file |
|---|---|
| Company name, tagline, phone, email, address, socials, GST | [`client/src/config/site.js`](client/src/config/site.js) |
| Colours, fonts | [`client/src/constants/theme.js`](client/src/constants/theme.js) *(also mirror in [`client/src/index.css`](client/src/index.css) `@theme` block)* |
| Navbar links (Home, Destinations, Packages…) | [`client/src/constants/navigation.js`](client/src/constants/navigation.js) |
| Hero heading, subtitle, buttons, stats, search options | [`client/src/data/hero.js`](client/src/data/hero.js) |
| Destinations (cities, descriptions, temples, places) | [`client/src/data/destinations.js`](client/src/data/destinations.js) |
| Packages (title, price, itinerary, inclusions…) | [`client/src/data/packages.js`](client/src/data/packages.js) |

> ⚠️ **Never put text like `"On Request"` into a `price` field.** It's a number field — components do math on it (`price * passengers`, discount %). For a package with no fixed price, keep `price: 0` and add `priceOnRequest: true` instead. The UI already knows how to show "On Request" and swap the checkout button for a "Request a Custom Quote" link when it sees that flag (see the `custom-yatra` entry in `packages.js` as a working example).
>
> ⚠️ **Two different "price" fields — don't edit only one.**
> `destinations.js` has `startingFrom` (shown on the **Destinations** page card). `packages.js` has `price` (shown on the **Packages** page card and the package detail page). They're separate on purpose — a city can have several packages at different prices, and `startingFrom` should show the cheapest one. **If you change a package's price and it's the cheapest package for that city, update `startingFrom` in `destinations.js` too**, or the destination card will keep showing the old number.
| Why Choose Us pillars | [`client/src/data/whyChooseUs.js`](client/src/data/whyChooseUs.js) |
| Pilgrimage Process 4 steps | [`client/src/data/process.js`](client/src/data/process.js) |
| Testimonials (name, quote, city) | [`client/src/data/testimonials.js`](client/src/data/testimonials.js) |
| Home page gallery tiles | [`client/src/data/gallery.js`](client/src/data/gallery.js) |
| FAQ questions and answers | [`client/src/data/faq.js`](client/src/data/faq.js) |
| Footer link columns | [`client/src/data/footer.js`](client/src/data/footer.js) |
| About page (story, values, team, numbers) | [`client/src/data/about.js`](client/src/data/about.js) |
| ANY image on the site | [`client/src/assets/images/`](client/src/assets/images/) folder + [`client/src/assets/images/index.js`](client/src/assets/images/index.js) |

---

## Home page — which section comes from which file?

Open [`client/src/pages/Home/Home.jsx`](client/src/pages/Home/Home.jsx) and you'll see this order. Each section reads from its own data file:

```
1. Hero                       ← data/hero.js         + assets/images/hero.jpg
2. FeaturedDestinations       ← data/destinations.js + assets/images/destinations/
3. PopularPackages            ← data/packages.js     + assets/images/packages/
4. WhyChooseUs                ← data/whyChooseUs.js
5. Process                    ← data/process.js
6. Testimonials               ← data/testimonials.js + assets/images/avatars/
7. Gallery                    ← data/gallery.js      + assets/images/gallery/
8. Faq                        ← data/faq.js
9. Newsletter                 ← (no data file; heading is hardcoded — see Newsletter.jsx)
```

Navbar and Footer come from `constants/navigation.js`, `data/footer.js`, and `config/site.js` and show on **every** page.

---

## Step-by-step: common edits

### Change your phone number, email, or address

Open [`client/src/config/site.js`](client/src/config/site.js). Find the `contact:` block and edit the values. Save.

```js
contact: {
  phone: "+91 98765 43210",           // ← change this
  phoneHref: "tel:+919876543210",     // ← keep the tel: prefix, digits only
  email: "hello@viatrip.in",          // ← change this
  emailHref: "mailto:hello@viatrip.in",
  whatsappHref: "https://wa.me/919876543210", // ← WhatsApp deep link
  address: { line1: "…", line2: "…", city: "…", pincode: "…" },
  hours: "Mon – Sat · 9am – 8pm IST",
},
```

The change appears immediately in the footer, contact page, and anywhere else those values are used.

### Change your social media links

Same file — `socials:` block:

```js
socials: {
  instagram: "https://instagram.com/viatrip.in",
  facebook:  "https://facebook.com/viatrip.in",
  youtube:   "https://youtube.com/@viatrip",
  twitter:   "https://x.com/viatrip",
  whatsapp:  "https://wa.me/919876543210",
},
```

### Change the hero image (main background)

1. Save your image as `hero.jpg` (any name works, but keeping this one is simplest).
2. Replace the existing file at `client/src/assets/images/hero/hero.jpg` with yours (same filename = zero code changes).
3. If you used a different filename, open [`client/src/assets/images/index.js`](client/src/assets/images/index.js) and update this line at the top:
   ```js
   import hero from "./hero/hero.jpg";   // ← change the path if your filename differs
   ```

### Change the hero heading, subtitle, or buttons

Open [`client/src/data/hero.js`](client/src/data/hero.js):

```js
const hero = {
  eyebrow: "Experience the Divine",
  headline: {
    lead: "Begin Your",         // ← "Begin Your" (white)
    accent: "Sacred Journey",   // ← "Sacred Journey" (gold gradient)
  },
  subtitle: "Explore the timeless beauty of…",   // ← body text
  primaryCta:   { label: "Explore Packages", href: "/packages" },
  secondaryCta: { label: "Talk to an Expert", href: "/contact" },
  stats: [
    { value: "25K+",  label: "Happy Pilgrims" },   // ← the 4 stat cards
    …
  ],
  search: { destinations: [ … ], durations: [ … ] }, // ← search dropdown options
};
```

### Add or edit a destination (e.g. add Kedarnath)

Open [`client/src/data/destinations.js`](client/src/data/destinations.js). It's an array — copy the last block (`{ slug: "vrindavan", … }`), paste it at the end, and change the values:

```js
{
  slug: "kedarnath",                      // ← MUST be unique, lowercase, no spaces
  name: "Kedarnath",
  state: "Uttarakhand",
  tagline: "Abode of Lord Shiva in the Himalayas",
  summary: "One of the twelve Jyotirlingas…",
  image: images.destinations.kedarnath,   // ← must match a key in assets/images/index.js
  highlights: ["Kedarnath Temple", "Bhairavnath Shrine", …],
  startingFrom: 15999,
  duration: "5 Days · 4 Nights",
  rating: 4.9,
  reviewCount: 320,
  intro: [ "Kedarnath sits at 3,583 m…" ],   // paragraphs
  placesToVisit: [ { name: "…", body: "…" }, … ],
  temples:       [ { name: "…", note: "…" }, … ],
  mapEmbedUrl:   "https://www.google.com/maps?q=Kedarnath,India&output=embed",
  bestTimeToVisit: "May to October",
  gettingThere:    "Nearest airport: Dehradun (DED)",
  tips: [ "Carry warm clothes even in summer.", … ],
},
```

Then drop the image at `client/src/assets/images/destinations/kedarnath.jpg` and add it to [`assets/images/index.js`](client/src/assets/images/index.js) (see next section).

### Add or edit a package

Open [`client/src/data/packages.js`](client/src/data/packages.js). Same pattern — copy an existing block, change the values. Key fields:

- `slug` — unique URL-friendly id (`/packages/<slug>`)
- `destinationSlugs` — array of destination slugs this package covers (`["mathura", "vrindavan"]`)
- `image` — reference into the image manifest
- `price` / `originalPrice` — plain numbers in rupees
- `nights` — used by the packages-page duration filter
- `badge` — `"Bestseller"`, `"New"`, `"Popular"` or `""`
- `itinerary` — day-by-day objects with `{ day, title, body }`
- `inclusions` / `exclusions` / `highlights` / `hotels`

### Edit testimonials

Open [`client/src/data/testimonials.js`](client/src/data/testimonials.js). Each item:

```js
{
  id: 4,
  name: "Anjali & Rakesh Sharma",
  city: "Jaipur, Rajasthan",
  trip: "Braj Parikrama — Mathura & Vrindavan",
  rating: 5,
  quote: "The Govardhan parikrama was the most peaceful morning of our lives…",
  avatar: images.avatars[4],   // must exist in assets/images/avatars/
},
```

### Edit FAQ

Open [`client/src/data/faq.js`](client/src/data/faq.js). Add / remove items in the `items:` array — each is just `{ q: "…", a: "…" }`.

### Edit the navbar

Open [`client/src/constants/navigation.js`](client/src/constants/navigation.js). Add or remove items in the `navigation` array.

### Edit the footer link columns

Open [`client/src/data/footer.js`](client/src/data/footer.js). Each column has a `title` and a `links` array.

### Edit the About page

Open [`client/src/data/about.js`](client/src/data/about.js). It controls the story paragraphs, the 4 KPI numbers, the values, and the team.

---

## Images — how to swap them

### One central manifest

Every image on the site is imported through **one file**: [`client/src/assets/images/index.js`](client/src/assets/images/index.js). No component ever references an image path directly — they always import `images` from this manifest and use e.g. `images.destinations.varanasi`.

**Right now every destination, package, gallery and avatar slot points at a placeholder image** — that's intentional, so the site never crashes while you're still collecting your own photos. Your job is to add real files and swap the placeholder for a real import.

The folder layout under [`client/src/assets/images/`](client/src/assets/images/):

```
assets/images/
├── index.js                ← the manifest — the single source of truth
├── hero/
│   └── hero.jpg             ← main hero background (already wired up)
├── destinations/            ← put varanasi.jpg, ayodhya.jpg, etc. here
├── packages/                ← put varanasi-classic.jpg, etc. here
├── gallery/                 ← put 1.jpg .. 8.jpg here
└── avatars/                 ← put 1.jpg, 2.jpg, 3.jpg here
```

### To add your destination photos (example: Varanasi)

1. Save your photo as `varanasi.jpg` and drop it into `client/src/assets/images/destinations/`.
2. Open [`client/src/assets/images/index.js`](client/src/assets/images/index.js). Near the top, uncomment this line by removing the `//`:
   ```js
   import varanasi from "./destinations/varanasi.jpg";
   ```
3. A few lines down, find the `destinations` object and change the placeholder to your real import:
   ```js
   const destinations = {
     varanasi: varanasi,     // ← was: placeholder
     ayodhya: placeholder,
     prayagraj: placeholder,
     mathura: placeholder,
     vrindavan: placeholder,
   };
   ```
4. Repeat for each city you have a photo for. Cities still on `placeholder` will keep showing the fallback image until you add theirs — the site never breaks.

### To add package photos

Same pattern in the same file — uncomment the matching `import … from "./packages/…"` line near the top, then set the real import in the `packages` object (keyed by package slug, e.g. `"varanasi-classic"`).

### To add gallery photos

Same pattern — uncomment `import gallery1 from "./gallery/1.jpg"` etc., then set it in the `gallery` object (keyed `1` through `8`).

### To add testimonial avatars

Same pattern — the `avatars` object is keyed `1`, `2`, `3` (matching the `id` field in `data/testimonials.js`).

### To add a brand-new destination (e.g. Kedarnath) that isn't in the manifest yet

1. Drop `kedarnath.jpg` into `client/src/assets/images/destinations/`.
2. Add an import line near the top of `index.js`:
   ```js
   import kedarnath from "./destinations/kedarnath.jpg";
   ```
3. Add it to the `destinations` object:
   ```js
   const destinations = {
     …
     kedarnath,   // shorthand for kedarnath: kedarnath
   };
   ```
4. In [`data/destinations.js`](client/src/data/destinations.js), reference it as `image: images.destinations.kedarnath`.

### Image tips

- **Format:** JPG for photos, WebP for smaller size, PNG for logos/transparent
- **Size:** hero image at least 1920×1080; card images around 800×600
- **File size:** compress to under 500 KB per image ([tinypng.com](https://tinypng.com) is free)
- **Filename:** lowercase, hyphens not spaces (`ram-mandir.jpg`, not `Ram Mandir.jpg`)

---

## Colours and fonts

Two places must stay in sync:

1. [`client/src/index.css`](client/src/index.css) — the `@theme { … }` block at the top (Tailwind reads this to generate utility classes like `bg-saffron-500`)
2. [`client/src/constants/theme.js`](client/src/constants/theme.js) — the JavaScript mirror (some inline styles read from this)

To change the primary saffron colour, edit `--color-saffron-500` in **both** files.

Fonts are loaded from Google Fonts in [`client/index.html`](client/index.html). Change the `<link>` and the `--font-heading` / `--font-body` variables.

---

## Managing content through the admin panel (once the server is live)

Destinations and packages can also be managed **without touching code** via the admin panel:

1. Sign in at `/login` with your admin account
2. Go to `/admin`
3. Click Packages or Destinations
4. Use the New / Edit / Archive buttons — changes save to MongoDB immediately and appear on the public site

Contact-form submissions and newsletter signups also appear in the admin Inbox.

Static content (hero, testimonials, FAQ, footer, about) still lives in the data files — the admin panel doesn't cover those yet.

---

## After making changes

**Local development:** save the file — the browser refreshes automatically (`npm run dev` inside `client/`).

**Production:** commit your changes and push. Vercel rebuilds and redeploys automatically. You'll see the update on the live site in ~1 minute.

---

## Troubleshooting

- **My change isn't showing up** → hard-refresh the browser (`Ctrl+Shift+R` on Windows)
- **The image is broken** → filename mismatch. Check the exact spelling in `assets/images/index.js`
- **The site broke after my edit** → open the terminal running `npm run dev` — the error message will point to the exact line
- **I want to undo my change** → close the file without saving, or `git checkout <file>` if already saved
