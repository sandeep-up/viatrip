# ViaTrip — The Complete Explanation

*Everything about this project, in plain language. Written so you can read it
once and be able to explain any part of the system out loud.*

---

## How to read this document

| Part | What it covers |
|---|---|
| [1. What this project is](#1-what-this-project-is) | The one-paragraph and one-page versions |
| [2. The big picture](#2-the-big-picture) | How the pieces fit together |
| [3. Following one request end to end](#3-following-one-request-end-to-end) | A single click traced through every file it touches |
| [4. The five hard problems](#4-the-five-hard-problems-this-project-solves) | **The interview material.** What makes this not a tutorial project |
| [5. Every module explained](#5-every-module-explained) | File by file, what it does and why |
| [6. The data model](#6-the-data-model) | Every collection, every important field |
| [7. Every API endpoint](#7-every-api-endpoint) | The full surface, grouped by area |
| [8. The frontend](#8-the-frontend) | How the React side is organised |
| [9. Novelty](#9-novelty-how-this-differs-from-an-ordinary-project) | Honest comparison against a typical MERN booking app |
| [10. Interview answers](#10-interview-answers-prepared) | Prepared responses to the questions you will actually get |
| [11. Weaknesses](#11-weaknesses-and-honest-answers) | What is wrong with it, and how to answer when asked |

---

## 1. What this project is

**One paragraph.** ViaTrip is a pilgrimage travel booking platform. Customers
browse tour packages and hotels, book and pay online, and cancel if plans
change. Staff manage everything through a dashboard — content, inventory,
pricing, refunds — without a developer touching the code. It is about 21,000
lines of JavaScript across a Node/Express API and a React frontend, backed by
MongoDB, with Razorpay handling money.

**What makes it more than a CRUD app.** Three things happen here that a normal
student project does not attempt:

1. **Real money moves, and it moves correctly.** Payments are verified by
   cryptographic signature, refunds are calculated from staff-configurable
   rules, and every financial event is written to an append-only log.
2. **Two people cannot book the last seat.** The inventory system is built so
   that simultaneous checkouts cannot oversell, which is a genuine concurrency
   problem, not a theoretical one.
3. **Nothing on the site is hardcoded.** Text, images, menu items, tax rates,
   cancellation policies — a non-technical manager edits all of it from a
   dashboard.

---

## 2. The big picture

### The two halves

```
┌──────────────────────────────┐         ┌────────────────────────────────┐
│         CLIENT               │         │           SERVER               │
│    React + Vite (browser)    │         │     Node + Express (cloud)     │
│                              │  HTTPS  │                                │
│  Pages    → what you see     │ ──────► │  Routes      → the address     │
│  Services → how it asks      │  JSON   │  Middleware  → the bouncers    │
│  Context  → shared memory    │ ◄────── │  Controllers → the coordinator │
│                              │         │  Services    → the thinkers    │
└──────────────────────────────┘         │  Models      → the shape       │
                                         └──────────────┬─────────────────┘
                                                        │
                            ┌───────────────────────────┼──────────────────┐
                            │                           │                  │
                     ┌──────▼──────┐           ┌────────▼────────┐  ┌──────▼─────┐
                     │   MongoDB   │           │    Razorpay     │  │   Resend   │
                     │  the data   │           │   the money     │  │  the email │
                     └─────────────┘           └─────────────────┘  └────────────┘
```

### The layers on the server, and why they exist

Think of a restaurant.

| Layer | Restaurant analogy | What it actually does |
|---|---|---|
| **Route** | The menu | Says which URL exists and who is allowed to ask for it |
| **Middleware** | The doorman | Checks your ID (auth), checks your order makes sense (validation) |
| **Controller** | The waiter | Takes the order, coordinates, brings back the answer. Does no cooking. |
| **Service** | The chef | Does the actual thinking — calculating refunds, reserving seats |
| **Model** | The recipe card | Defines what a "Booking" is and refuses to save a broken one |

**Why separate them at all?** Because the controller is full of web concerns
(`req`, `res`, status codes) and the service is full of business logic. If you
mix them, you cannot test the business logic without pretending to be a web
browser. Keeping the refund calculation in a service means you can call it with
plain numbers and check the answer.

This is the single most important structural idea in the project, and it is
worth saying in an interview.

---

## 3. Following one request end to end

Let us trace **one click**: a customer presses "Confirm and Pay" on a tour
package. This is the most complex path in the system, and if you understand it
you understand the project.

### Step 1 — The browser (client)

**File:** `client/src/pages/Booking/Booking.jsx`

The customer has filled in a 4-step wizard: departure, passengers, contact,
review. On the final button press:

```js
const { booking, razorpay } = await bookingsApi.create({
  packageId: pkg._id,
  slotId,                    // which departure date
  passengers: [...],         // who is travelling
  contact: {...},
  couponCode: coupon.applied?.code,
});
```

### Step 2 — The API helper

**File:** `client/src/services/resourceService.js`

```js
create: (payload) => api.post("/bookings", payload).then(unwrap)
```

`unwrap` pulls `.data.data` out of the response, so the page gets clean data
instead of a nested envelope.

### Step 3 — The axios instance

**File:** `client/src/services/api.js`

Before the request leaves the browser, a **request interceptor** attaches the
access token to the `Authorization` header. This is why no page ever has to
remember to send credentials — it happens once, centrally.

There is also a **response interceptor** doing something clever, explained in
§4.5.

### Step 4 — The request arrives

**File:** `server/src/app.js`

The request passes through a chain of middleware, **in order**:

```
helmet()          → sets security headers
cors()            → is this browser origin allowed?
express.json()    → turn the JSON body into a JavaScript object
cookieParser()    → read the refresh-token cookie
rateLimit()       → has this IP made too many requests?
```

Then it reaches `app.use("/api/v1", routes)`.

### Step 5 — Finding the right handler

**File:** `server/src/routes/bookingRoutes.js`

```js
router.use(authRequired);                                  // must be signed in
router.post("/", validate(createBookingSchema), ctrl.createBooking);
```

Two guards run before the controller:

- **`authRequired`** (`middleware/auth.js`) — reads the token, verifies the
  signature, looks the user up in the database, and attaches them to
  `req.user`. If anything fails, it stops here with a 401.
- **`validate(createBookingSchema)`** (`middleware/validate.js`) — checks the
  body against a Joi schema. A missing passenger age, a malformed phone number,
  a travel date in the past — all rejected here with a clear message, before
  any business logic runs.

### Step 6 — The controller coordinates

**File:** `server/src/controllers/bookingController.js` → `createBooking`

This is the waiter. In order:

1. **Load the package.** Is it active? Is it quote-only? (`priceOnRequest`
   packages can't be booked directly.)
2. **Check the gates.** `SiteContent` says whether email verification is
   required before booking. If yes and the user isn't verified → 403.
3. **Resolve the departure.** If a `slotId` was given, load that slot, use its
   price override if it has one, and take its date as the travel date.
4. **Validate preferences.** Is the chosen pickup point actually offered on
   this departure?
5. **Calculate the price.**
   ```
   subtotal = pricePerPerson × passengers
   discount = coupon.evaluate(...)       ← may reject the coupon
   taxes    = (subtotal − discount) × taxPercent / 100
   total    = subtotal − discount + taxes
   ```
   Note the order: tax is charged on the *discounted* amount, which is both
   correct and what a customer expects.
6. **Reserve the seats.** ← *This is the interesting part. See §4.1.*
7. **Create the booking** with `status: "pending_payment"`.
8. **Ask Razorpay for an order** — this returns an order id the browser needs.
9. **Save the order id** onto the booking and respond.

**The critical detail:** steps 7–9 are wrapped in a `try/catch`. If Razorpay is
down, the `catch` **releases the seats** that step 6 reserved. Without this, a
payment gateway hiccup would permanently shrink the departure's capacity.

### Step 7 — Back in the browser: payment

**File:** `client/src/pages/Booking/Booking.jsx`

```js
await loadRazorpay();                       // load the gateway's script
const payment = await openCheckout({ ... }); // the payment popup
```

The customer pays. Razorpay returns three values: `razorpay_order_id`,
`razorpay_payment_id`, `razorpay_signature`.

### Step 8 — Verification

```js
const confirmed = await bookingsApi.verify({ bookingId, ...payment });
```

**File:** `server/src/controllers/bookingController.js` → `verifyPayment`

The server does **not** trust the browser's claim that payment succeeded.
Instead it recomputes a signature:

```
expected = HMAC-SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)
```

If `expected === razorpay_signature`, the payment is genuine — because only
Razorpay and this server know the secret. A malicious user cannot forge it.

On success:
- booking → `confirmed`, payment → `paid`
- package/hotel booking count incremented
- coupon marked as used (only now — not when it was applied)
- an audit log entry written
- a confirmation email + in-app notification sent

**Idempotency:** if this endpoint is called twice (double-click, network
retry), the second call sees `status === "confirmed"` and returns early. Without
that check, the coupon would be burned twice and the booking count inflated.

### Step 9 — The safety net

**File:** `server/src/controllers/webhookController.js`

What if the customer's browser crashes between paying and calling `/verify`?
The money left their account but the booking says pending.

Razorpay independently calls `POST /api/v1/webhooks/razorpay`. That endpoint
confirms the booking using the same logic. So the booking gets confirmed
whether or not the browser survived.

*This webhook has two subtleties covered in §4.3 and §4.4.*

---

## 4. The five hard problems this project solves

**This section is the interview.** Everything above is plumbing that any
competent developer could write. What follows is the part that shows judgement.

---

### 4.1 — Two people, one last seat

**The problem.** A departure has 1 seat left. Two customers press "Book" at the
same instant.

The naive code every tutorial writes:

```js
const slot = await Slot.findById(slotId);        // both read: 1 seat free
if (slot.seatsBooked + seats <= slot.capacity) { // both pass the check
  slot.seatsBooked += seats;
  await slot.save();                             // both save
}
```

Both succeed. The departure is oversold. Someone gets turned away at the bus
door, and you find out from an angry phone call.

This is a **race condition** — the gap between *checking* and *acting* is where
the other request slips in.

**The fix** (`bookingController.js`):

```js
async function reserveSeats(slotId, packageId, seats) {
  return Slot.findOneAndUpdate(
    {
      _id: slotId,
      package: packageId,
      status: "open",
      date: { $gte: new Date() },
      $expr: { $gte: [{ $subtract: ["$capacity", "$seatsBooked"] }, seats] },
    },
    { $inc: { seatsBooked: seats } },
    { new: true }
  );
}
```

**Why this works.** The condition and the increment are *one database
operation*. MongoDB guarantees a single document update is atomic — no other
write can interleave. The database evaluates "are there enough seats?" and
"take the seats" together, or does neither.

The `$expr` line is the whole trick: it says *only match this document if
`capacity − seatsBooked >= seats`*. If two requests arrive together, one
matches and increments; the other finds no matching document and gets `null`
back, which the controller turns into a clean "sorry, just sold out" message.

**Say this in an interview:** *"I moved the check and the write into a single
atomic operation, so the database arbitrates instead of my application code. It
turns a race condition into a clean failure for whoever loses."*

---

### 4.2 — Hotel rooms are harder than bus seats

A bus seat is one number. A hotel stay is a **range of dates**, and a room free
on the 3rd may be sold out on the 4th.

**File:** `services/roomAvailabilityService.js`

The system stores one row per `(hotel, room type, date)` in `RoomInventory`.
Booking 5–8 March means claiming three separate nights: the 5th, 6th, and 7th.

> **Note on the checkout night.** A stay from the 5th to the 8th occupies the
> nights of the 5th, 6th and 7th — the room is free again on the 8th. Ranges are
> half-open, `[checkIn, checkOut)`. Getting this wrong overcounts every stay by
> one night.

**The all-or-nothing problem.** What if nights 1 and 2 succeed and night 3 is
full? You cannot leave the customer holding two-thirds of a stay.

```js
const claimed = [];
for (const night of nights) {
  const won = await RoomInventory.findOneAndUpdate(
    { hotel, roomCode, date: night, booked: { $lte: totalRooms - rooms } },
    { $inc: { booked: rooms } },
    { new: true }
  );

  if (!won) {
    await releaseNights(hotelId, roomCode, claimed, rooms);  // hand back
    throw ApiError.conflict(`${label} is fully booked.`);
  }
  claimed.push(night);
}
```

Every claimed night is remembered. The moment one fails, the rest are returned.
There is no window where a half-reserved stay is visible as confirmed.

**One subtlety worth noticing.** Each night needs a row to exist before it can
be incremented, but an upsert whose filter includes the capacity guard would
raise a duplicate-key error instead of a clean "no capacity" miss. So the code
does it in two steps: `$setOnInsert` to ensure the row exists, then the guarded
increment. Small detail, but it is the difference between a clear error and a
confusing crash.

---

### 4.3 — The webhook must read raw bytes

**File:** `server/src/app.js`, lines 58–70

```js
// MUST be mounted before express.json()
app.post(
  "/api/v1/webhooks/razorpay",
  express.raw({ type: "application/json", limit: "1mb" }),
  razorpayWebhook
);

app.use(express.json({ limit: "1mb" }));   // everything else
```

**Why this matters.** Razorpay signs the webhook by computing an HMAC over the
*exact bytes* it sent. To verify, the server must hash the identical bytes.

`express.json()` parses the body into a JavaScript object and throws the raw
bytes away. Re-serialising with `JSON.stringify()` does **not** reliably
reproduce them — key order can differ, whitespace differs, unicode escaping
differs. The signature would never match.

So this one route is mounted *before* the JSON parser, with `express.raw()`,
which keeps the body as a `Buffer`.

**This is a genuinely non-obvious bug** and a good thing to have hit. Most
people discover it by watching every webhook fail signature verification with
no idea why.

---

### 4.4 — The same webhook arriving twice

Payment gateways retry. If your server is slow to respond, Razorpay sends the
same event again. Without protection, a booking gets confirmed twice, a coupon
burned twice, a refund possibly issued twice.

**The solution** uses a database constraint rather than application logic:

```js
// AuditLog model
eventId: { type: String, default: null, index: true, unique: true, sparse: true }
```

```js
// webhookController.js
const logged = await AuditLog.record({ action: "webhook.received", eventId, ... });
if (!logged) {
  return res.json({ success: true, message: "Duplicate event ignored" });
}
```

`AuditLog.record` catches the duplicate-key error (code 11000) and returns
`null`. So the *first* delivery writes a row and proceeds; the *second* fails
the unique index and exits immediately.

**Why a database constraint instead of `if (alreadyProcessed)`?** Because a
check-then-act in application code is the same race condition as §4.1. Two
copies of the webhook arriving simultaneously would both check, both find
nothing, and both proceed. The unique index is enforced by the database, so
exactly one wins.

`sparse: true` matters too — it means rows with no `eventId` (ordinary audit
entries) do not all collide with each other on `null`.

---

### 4.5 — Sessions that refresh without the user noticing

**File:** `client/src/services/api.js`

Access tokens are short-lived on purpose — if one is stolen, it expires
quickly. But that means a user gets logged out mid-session, which is
infuriating.

The response interceptor handles this:

```js
let refreshInFlight = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (status !== 401 || original._retried || isRefreshCall) throw error;

    original._retried = true;
    if (!refreshInFlight) {
      refreshInFlight = api.post("/auth/refresh").finally(() => {
        refreshInFlight = null;
      });
    }
    await refreshInFlight;
    return api(original);          // replay the original request
  }
);
```

Three details, each guarding against a real failure:

1. **`refreshInFlight`** — if a page fires five requests at once and all five
   get a 401, you do not want five refresh calls. The shared promise means only
   the first triggers a refresh; the rest wait on the same one.
2. **`original._retried`** — prevents an infinite loop if the retried request
   also 401s.
3. **`isRefreshCall`** — if `/auth/refresh` itself returns 401, the session is
   genuinely dead. Retrying it would loop forever.

The refresh token lives in an **httpOnly cookie**, which JavaScript cannot
read — so a cross-site scripting attack cannot steal it.

---

## 5. Every module explained

### The server, layer by layer

#### `config/`

| File | What it does |
|---|---|
| `env.js` | Reads environment variables **once**, in one place. The rest of the code never touches `process.env`. |
| `db.js` | Opens the MongoDB connection. |
| `roles.js` | Defines who can do what. Explained below. |
| `cloudinary.js` | Image hosting credentials. |

**`roles.js` is worth understanding.** There are four roles, and the split is
deliberate:

```js
WEBSITE_ROLES  = ["manager"]   // owns everything VISIBLE on the site
BUSINESS_ROLES = ["admin"]     // owns the MONEY and the operations
STAFF_ROLES    = ["manager", "admin"]
```

A **manager** edits packages, hotels, destinations, gallery, FAQs, homepage
text. They cannot see a customer's payment or issue a refund.

An **admin** manages bookings, refunds, users, and guide verification. They
*cannot* edit website content.

This is **separation of duties** — a real principle from finance and security.
The person who writes marketing copy should not be able to move money. Most
student projects have one "admin" who can do everything; this one has a
deliberate boundary, and route files import from `roles.js` rather than
hardcoding role strings, so changing the policy is a one-line edit.

#### `middleware/`

| File | What it does |
|---|---|
| `auth.js` | `authRequired` verifies the token and loads the user. `requireRole(...)` checks their role. |
| `validate.js` | Runs a Joi schema against the request body. Rejects bad input before controllers see it. |
| `errorHandler.js` | One place that turns any thrown error into a JSON response. |
| `notFound.js` | 404 for unmatched routes. |
| `upload.js` | Handles file uploads (multer). |

**Why `authRequired` re-reads the user from the database** instead of trusting
the token payload: a token is a signed snapshot. If an admin demotes someone or
deactivates an account, the old token stays cryptographically valid until it
expires. Re-reading means a revocation takes effect on the next request rather
than up to a week later. The cost is one indexed lookup.

#### `services/` — where the thinking lives

| File | What it does |
|---|---|
| `refundService.js` | **Calculates** what a cancellation is worth. Pure — no database writes. |
| `refundProcessor.js` | **Executes** the refund. Talks to Razorpay, updates records. |
| `roomAvailabilityService.js` | Hotel night-by-night reservation and release. |
| `razorpayService.js` | Creating orders, verifying signatures, issuing refunds. |
| `notificationService.js` | One call → in-app notification + email. |
| `emailTemplates.js` | The actual email HTML and text. |
| `voucherService.js` | Generates the printable booking voucher with a QR code. |
| `bookingMaintenanceService.js` | Scheduled jobs — reclaim abandoned checkouts, complete finished trips. |
| `ratingService.js` | Recomputes package/hotel star ratings from approved reviews. |
| `guideService.js` | Auto-assigns guides to bookings near departure. |
| `otpService.js` / `authService.js` | Verification codes and session logic. |

**Why `refundService` and `refundProcessor` are separate.** One decides *how
much*, the other *moves the money*. Splitting them means the calculation can be
called to show a customer a preview — "you would get ₹4,200 back" — without any
risk of accidentally issuing a refund. Same function, two uses, zero danger.

---

## 6. The data model

### The collections

| Collection | What it represents |
|---|---|
| `User` | Everyone — customers, guides, managers, admins. One collection, four roles. |
| `Package` | A tour product. |
| `Slot` | One dated departure of a package, with capacity. |
| `PickupPoint` | A boarding location. |
| `Hotel` | A property, with room types embedded. |
| `RoomInventory` | One row per hotel + room type + **date**. |
| `Booking` | A purchase. Covers both tours and hotel stays. |
| `Refund` | One refund attempt against a booking. |
| `Coupon` | A discount code and its rules. |
| `Review` | A rating, moderated before it goes live. |
| `Notification` | An in-app message. |
| `AuditLog` | Append-only record of money events. |
| `SiteContent` | **A single document** holding all editable site content. |

### Three modelling decisions worth defending

**1. One `Booking` collection for tours *and* hotels.**

```js
kind: { type: String, enum: ["package", "hotel"], default: "package" }
```

A hotel stay and a tour booking are different shapes — one has passengers and a
departure, the other has check-in/check-out and rooms. It is tempting to make
two collections.

They share one because everything *after* the booking is identical: payment,
cancellation, refund calculation, audit logging, notifications. Two collections
would mean two copies of the refund engine, and the second copy is where the
bug lives.

A `pre("validate")` hook enforces that each kind carries its own required
fields, since `required: true` cannot express "required only when kind is
hotel".

**2. `SiteContent` is a single document ("singleton").**

Every piece of editable text on the site lives in one document. There is no
`_id` to look up — a static method fetches or creates the one that exists.

Why one document rather than a `settings` collection with key/value rows? Because
the whole thing is read on every page load. One document is one query. And
because it is naturally hierarchical (`hero.headline`, `contact.phone`) which
maps to nested objects far better than flat rows.

**3. `Route`-style snapshots: prices are frozen at booking time.**

```js
priceSnapshot: {
  pricePerPerson, passengers, subtotal, discount, taxes, total, currency
}
```

The booking does not link to the package's current price — it copies it. If the
package price changes next month, last month's invoice must still show what the
customer actually paid.

**This is a real principle:** transactional records snapshot, they do not
reference. Getting it wrong means your historical financials silently rewrite
themselves.

---

## 7. Every API endpoint

Base path: `/api/v1`.

### Auth
| Method | Path | Who |
|---|---|---|
| POST | `/auth/register` | public |
| POST | `/auth/login` | public |
| POST | `/auth/otp/begin` · `/auth/otp/verify` | public |
| POST | `/auth/google` | public |
| POST | `/auth/refresh` | cookie |
| POST | `/auth/logout` | signed in |
| GET | `/auth/me` | signed in |
| POST | `/auth/verify/send` · `/auth/verify/confirm` | signed in |

### Bookings
| Method | Path | Who |
|---|---|---|
| POST | `/bookings` | customer (tour) |
| POST | `/bookings/hotel` | customer (stay) |
| POST | `/bookings/verify` | customer |
| GET | `/bookings/mine` | customer |
| GET | `/bookings/mine/:id/voucher` | customer |
| GET | `/bookings/mine/:id/cancellation-quote` | customer — **preview a refund** |
| POST | `/bookings/mine/:id/cancel` | customer |
| GET | `/bookings` | admin |
| PATCH | `/bookings/:id/status` · `/assign-guide` | admin |

### Refunds
| Method | Path | Who |
|---|---|---|
| GET | `/refunds/mine` | customer |
| GET | `/refunds` · `/refunds/audit` | admin |
| POST | `/refunds/:id/approve` · `/retry` · `/reject` | admin |

### Catalogue (read: public · write: manager)
`/packages` · `/destinations` · `/hotels` · `/gallery` · `/faqs` ·
`/site-content` · `/slots` · `/pickup-points`

Hotels additionally expose `/hotels/cities` and
`/hotels/:slug/availability?checkIn&checkOut&guests&rooms`.

### Other
`/reviews` (submit, moderate) · `/notifications` · `/coupons/validate` ·
`/users` · `/guides` · `/contact` · `/newsletter` ·
`/webhooks/razorpay` (Razorpay only)

---

## 8. The frontend

### Structure

```
client/src/
  pages/         one folder per screen
  components/
    ui/          buttons, cards — no business logic
    common/      shared pieces (PackageCard, Seo, PageHeader)
    booking/     the checkout wizard's parts
    admin/       dashboard-only pieces
    home/        one folder per homepage section
  context/       app-wide shared state
  services/      all API calls
  hooks/         reusable logic (useFetch)
  routes/        the URL map
```

### The three contexts

| Context | Holds |
|---|---|
| `AuthContext` | Who is signed in. Login, logout, token refresh. |
| `SiteContext` | All editable site content, fetched once at startup. |
| *(theme/toast where used)* | UI-level shared state |

**`SiteContext` has a detail worth mentioning.** It starts with a *fallback*
built from static files, then replaces it with the API response:

```js
const [content, setContent] = useState(buildFallback);
```

So if the API is briefly unreachable, the site still renders with sensible
defaults instead of showing a blank page. The merge is per-section, so a field
the database does not set still resolves to the fallback.

### How a page gets data

```js
const { data, loading, error } = useFetch(() => packagesApi.list(), []);
```

`useFetch` (`hooks/useFetch.js`) handles the loading flag, the error, and — importantly
— a `cancelled` guard so a response arriving after the component unmounts is
discarded rather than causing a state update on a dead component.

---

## 9. Novelty — how this differs from an ordinary project

Be honest here. The *feature list* is not novel: booking sites exist. What is
unusual is the **engineering rigour** applied to a student project.

### Side by side

| Concern | Typical MERN booking project | ViaTrip |
|---|---|---|
| **Concurrency** | Not considered. Read, check, write. | Atomic conditional updates; overselling is impossible |
| **Payments** | `if (paymentSuccess)` from the client | HMAC-SHA256 signature verification server-side |
| **Webhooks** | Absent | Present, signature-verified, idempotent, raw-body mounted |
| **Refunds** | Manual, or absent | Configurable policy slabs, automated payout, single guarded path |
| **Abandoned checkouts** | Seats held forever | Swept after 30 min, inventory returned |
| **Content** | Hardcoded in JSX | Fully manager-editable through a CMS layer |
| **Roles** | One "admin" | Four roles with deliberate separation of duties |
| **Audit** | None | Append-only log of every money event |
| **Financial history** | Live references (prices rewrite themselves) | Snapshotted at booking time |
| **Hotel inventory** | A single "available" boolean | Per-night, per-room-type counters |

### The three things to lead with

If you get sixty seconds, say these:

1. **"I made overselling structurally impossible."** Not "I validated
   capacity" — the check and the write are one atomic database operation, so
   the database arbitrates between simultaneous requests rather than my code.

2. **"Payment confirmation cannot be faked, and cannot be replayed."** The
   client's claim of success is ignored; the server verifies a cryptographic
   signature. And a duplicate webhook is stopped by a unique database index
   rather than an `if` statement, because an `if` has the same race condition.

3. **"Non-technical staff run the site."** Cancellation charges, refund timing,
   tax rate, every image and paragraph — all editable from a dashboard. A
   policy change is a form submission, not a deployment.

---

## 10. Interview answers, prepared

### "Walk me through your project."

> ViaTrip is a travel booking platform where customers book tour packages and
> hotel stays and pay online. The frontend is React, the backend is Node and
> Express with MongoDB, and Razorpay handles payments.
>
> The parts I found most interesting were the ones where correctness actually
> mattered. Booking involves inventory that two people can compete for, so I
> had to make overselling impossible rather than merely unlikely. Payments
> involve trusting a browser you cannot trust, so verification happens
> server-side with a cryptographic signature. And cancellations involve money
> going back out, so refunds run through a single guarded path with an audit
> trail.

### "What was the hardest bug?"

> The webhook signature never matched, and the code looked correct.
>
> The cause was middleware ordering. Razorpay signs the exact bytes it sends,
> but `express.json()` had already parsed the body and thrown the raw bytes
> away. Re-serialising does not reproduce them — key order and whitespace
> differ. I had to mount that one route with `express.raw()` *before* the JSON
> parser.
>
> What I took from it is that middleware order is part of the design, not just
> setup code.

### "How do you prevent double-booking?"

*(This is the question. Have the code ready.)*

> The naive version reads the slot, checks capacity, then saves. Two
> simultaneous requests both read "one seat left", both pass the check, and both
> save. That is a classic check-then-act race.
>
> I collapsed it into one atomic operation:
>
> ```js
> Slot.findOneAndUpdate(
>   { _id: slotId, $expr: { $gte: [{ $subtract: ["$capacity", "$seatsBooked"] }, seats] } },
>   { $inc: { seatsBooked: seats } }
> )
> ```
>
> MongoDB guarantees a single-document update is atomic. The condition and the
> increment happen together. If two requests race, one matches and wins, the
> other gets `null` and I return a clean "just sold out" message.
>
> I also had to handle the reverse: if Razorpay fails after seats are reserved,
> a catch block releases them. And a scheduled sweeper reclaims seats from
> checkouts abandoned for thirty minutes, so a closed payment window does not
> permanently shrink capacity.

### "Why MongoDB and not SQL?"

> Honestly, partly familiarity. But it fits: packages have deeply nested,
> variable data — itineraries, hotel lists, inclusions — which map naturally to
> documents and would need several join tables in SQL.
>
> The trade-off is real though. Route generation writes to three collections,
> and I needed a transaction for that, which in MongoDB requires a replica set.
> With Postgres I would have got that for free. If the money side grew more
> complex, that argument would get stronger.

### "What would you do differently?"

> Two things.
>
> Tests. The money paths — refund calculation, seat reservation, signature
> verification — are exactly what should have been test-driven, and I wrote them
> without tests. I have since added tests to my other projects and it changed how
> I work.
>
> And I would have written the audit log first rather than late. Once it
> existed, debugging the payment flow got dramatically easier, and I wished I
> had it from the start.

---

## 11. Weaknesses and honest answers

Knowing these makes you *more* credible, not less. An interviewer who finds a
weakness you already named trusts everything else you said.

| Weakness | Honest answer |
|---|---|
| **Not fully tested end to end** | "The structure is verified and the logic is reviewed, but I have not run a full production load test. I would want tests around the money paths before real traffic." |
| **No automated test suite here** | "It is my main regret on this project. My route optimizer has ~50 tests; I learned the lesson afterwards." |
| **Transactions need a replica set** | "Route/refund writes span collections. On Atlas that works; a standalone local mongod falls back to non-transactional with a warning. Documented, not hidden." |
| **Access token in memory, refresh in cookie** | "The refresh token is httpOnly so XSS cannot read it. The access token is short-lived to limit the damage window." |
| **Single currency, single country** | "Prices are INR and phone validation assumes Indian numbers. Internationalising would mean a currency table and per-region tax rules." |
| **No load testing** | "I have not measured behaviour under concurrent load. The atomic updates are correct by construction, but I would want to verify with a tool like k6." |

---

## Appendix — one-page cheat sheet

**Stack.** React + Vite · Node + Express · MongoDB + Mongoose · Razorpay ·
Cloudinary · Resend · JWT

**Scale.** ~21,000 lines · 20 models · 19 controllers · 14 services

**The five things that make it non-trivial:**
1. Atomic conditional updates prevent overselling
2. HMAC-SHA256 signature verification for payments
3. Idempotent webhooks via a unique database index
4. Configurable refund policy slabs with an audit trail
5. Full CMS layer — nothing on the site is hardcoded

**Roles.** customer · guide · manager (content) · admin (money) — deliberately
separated

**The one-sentence pitch.** *"A travel booking platform where the hard parts
are the ones you cannot see: making overselling structurally impossible,
verifying payments you cannot trust the browser about, and letting
non-technical staff change policy without a deployment."*
