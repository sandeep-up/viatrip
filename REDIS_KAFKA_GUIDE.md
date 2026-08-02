# Redis & Kafka — Setup and Explanation

*What was added, what you need to do, and how to explain it in an interview.*

---

## The short version

| | Redis | Kafka |
|---|---|---|
| **What it does here** | Caches data that is read constantly and written rarely | Moves emails/notifications off the request path |
| **Required?** | **No** | **No** |
| **Without it** | More database reads. Everything works. | Handlers run inline. Everything works. |
| **Your live site** | Unaffected — it has neither, and still runs | Unaffected |

**The single most important design decision:** both are *optional
accelerators*, never dependencies. If Redis is unreachable, every cache read
misses and falls through to MongoDB. If Kafka is absent, the event bus runs the
same handlers inline. Your deployed site keeps working exactly as it does now,
with no environment variables set.

That is not a compromise — it is the correct design. A cache that can take your
site down is worse than no cache.

---

## What you need to do

### Option A — Do nothing (site keeps working)

Genuinely a valid choice. The code is in place, `REDIS_URL` and
`KAFKA_BROKERS` are blank, and the app behaves exactly as before. You can talk
about the architecture without running the infrastructure.

**One thing you must do either way:**

```bash
cd server
npm install
```

This installs `ioredis` and `kafkajs`. Without it the server will not start,
because the config files import them at the top level.

> **Render deploys run `npm install` automatically**, so the live site picks
> this up on the next deploy with no action from you.

---

### Option B — Run them locally (recommended before an interview)

You want to have *seen* this work, not just read about it.

**1. Install Docker Desktop** if you don't have it — <https://docker.com>

**2. Start Redis and Kafka:**

```bash
cd "C:\Users\sande\Desktop\Viatrip\viatrip"
docker compose up -d
```

First run pulls the images (~2 minutes). Check they're up:

```bash
docker compose ps
```

**3. Point the server at them.** Open `server/.env` and set:

```
REDIS_URL=redis://localhost:6379
KAFKA_BROKERS=localhost:9092
```

**4. Start the API:**

```bash
cd server
npm run dev
```

You should now see:

```
[redis] connected
[kafka] producer connected → localhost:9092
[viatrip] cache=redis · events=kafka
```

**5. Start the consumer in a second terminal:**

```bash
cd server
npm run consumer
```

```
[consumer] listening on viatrip.booking, viatrip.payment, viatrip.refund
```

**6. Watch it work.** Make a booking and pay. The consumer terminal prints:

```
[consumer] booking.confirmed (a3f2...) handled in 412ms
```

That 412 ms is time the customer *did not* wait for. That is the whole point.

**7. Kafka UI** — open <http://localhost:8080> to see the topics and messages.
Good for a screen-share in an interview.

**Stop everything:**

```bash
docker compose down
```

---

### Option C — Managed services in production

Only worth doing if you want the live site to actually use them.

**Redis — [Upstash](https://upstash.com)** has a free tier. Create a database,
copy the `rediss://` URL, add it as `REDIS_URL` in Render's environment.

**Kafka — harder.** Free Kafka hosting barely exists; Confluent Cloud has a
trial, Upstash Kafka was discontinued. Also, Kafka only pays off if the
consumer runs continuously, which means a second Render service.

**My honest recommendation:** enable Redis in production (easy, real benefit),
and keep Kafka as a local/documented capability. Being able to say *"Redis is
live, Kafka runs locally because a second always-on worker isn't justified at
this traffic"* is a **better** answer than pretending you need Kafka at
100 requests a day. Interviewers respect knowing when *not* to use something.

---

## What was actually built

### Files added

```
server/src/config/redis.js               connection, degrades gracefully
server/src/config/kafka.js               producer/consumer factory
server/src/services/cacheService.js      cache-aside helpers
server/src/services/eventBus.js          publish() — Kafka or inline
server/src/services/eventHandlers.js     what each event does
server/src/scripts/consumer.js           the worker process
docker-compose.yml                       local Redis + Kafka + UI
```

### Files changed

| File | Change |
|---|---|
| `config/env.js` | Redis + Kafka config blocks |
| `app.js` | `/health` now reports both services |
| `server.js` | Connects at boot, disconnects on shutdown |
| `controllers/siteContentController.js` | Cached read, invalidate on write |
| `controllers/packageController.js` | Cached list + detail, invalidate on write |
| `controllers/bookingController.js` | Publishes events instead of calling notifications |
| `services/refundProcessor.js` | Publishes `refund.processed` |
| `package.json` | `ioredis`, `kafkajs`, `npm run consumer` |

---

## Redis — how it works

### What is cached, and why

| Key | TTL | Why |
|---|---|---|
| `site:content` | 1 hour | Read on **every page load**, written maybe weekly. Thousands of reads per write. |
| `packages:list:*` | 5 min | The catalogue. Read constantly, edited occasionally. |
| `packages:detail:<slug>` | 5 min | Same. |

### What is deliberately NOT cached

**Anything to do with inventory, bookings, or payments.**

This matters, and it is worth saying out loud in an interview:

> *"I did not cache seat availability. Serving a stale seat count would let two
> people book the last seat — which is the exact bug the atomic reservation
> logic exists to prevent. Putting a cache in front of inventory would quietly
> reintroduce the race condition I designed the system to avoid."*

Knowing what *not* to cache demonstrates more understanding than caching
everything.

### The pattern: cache-aside

```js
const doc = await cacheWrap("site:content", 3600, async () => {
  return (await SiteContent.getSingleton()).toObject();
});
```

Ask the cache. On a miss, compute and store. If Redis is down, `cacheWrap`
just calls the function — the caller cannot tell the difference apart from
speed.

### Invalidation — the interesting part

> *"There are only two hard things in Computer Science: cache invalidation and
> naming things."* — Phil Karlton

Two decisions here worth defending:

**1. Invalidate AFTER the write, never before.**

```js
const doc = await SiteContent.findOneAndUpdate(...);  // write first
await cacheDel(cacheKeys.siteContent());              // then clear
```

Clearing first opens a window: a concurrent read repopulates the cache from the
*old* row, and the cache is now stale until the TTL expires. Writing first means
any repopulation afterwards reads the new value.

**2. Wipe the namespace, don't compute exactly which keys changed.**

One package changing can affect the "all" listing, its destination's listing,
the featured set, and several duration filters. Working out precisely which
keys to delete is error-prone, and getting it wrong leaves stale data on a page
nobody thought to check. `SCAN` + delete over the `packages:` prefix is always
correct, and these keys are cheap to rebuild.

**Why SCAN and not KEYS:** `KEYS *` blocks the entire Redis server while it
walks the keyspace. On a busy instance that is a self-inflicted outage. SCAN
walks in batches and lets other commands interleave.

### Also worth mentioning

- **TTL as a safety net.** Even with explicit invalidation, everything expires.
  A missed invalidation self-heals within an hour instead of serving stale
  content forever.
- **Empty results are not cached.** An empty catalogue is usually transient
  (mid-seed, mid-deploy); caching it would make the site look broken for the
  full TTL.
- **Sorted cache keys.** `{a:1,b:2}` and `{b:2,a:1}` are the same query. Without
  sorting they'd produce two keys and halve the hit rate.
- **`allkeys-lru` with a 256 MB cap** in docker-compose — every key is
  reconstructable from MongoDB, so evicting the least-recently-used is safe.

---

## Kafka — how it works

### The honest justification

Be careful here. An interviewer will ask *"why does a booking site need
Kafka?"*, and "for scale" is a weak answer.

**The real answer:**

> *"It's not about throughput at my traffic. It's about decoupling. Before, when
> a payment was verified, the same request also sent a confirmation email, wrote
> a notification, and updated counters — so the customer's checkout waited on
> the email provider. If Resend was slow, checkout felt slow. If Resend was
> down, I had to choose between failing the request or silently dropping the
> email.*
>
> *Now the request records the payment and publishes an event, then returns. A
> separate consumer handles the side effects, retries on its own, and can be
> deployed or scaled independently. If the email service is down for ten
> minutes, the events wait in the topic rather than being lost.*
>
> *Whether that justifies operating Kafka at my current traffic is a fair
> question — I'd say no, which is why it's optional and the code runs inline
> without it."*

That last sentence is the one that lands. It shows you can evaluate a
technology rather than just adopt it.

### The flow

```
Customer pays
      │
      ▼
verifyPayment()  ── records the money, publishes ──► "booking.confirmed"
      │                                                      │
      ▼                                                      │
  HTTP 200 (customer is done)                                │
                                                             ▼
                                              ┌──────────────────────────┐
                                              │  consumer process        │
                                              │  · confirmation email    │
                                              │  · in-app notification   │
                                              │  · analytics            │
                                              └──────────────────────────┘
```

### Events

| Event | Published when | Handler does |
|---|---|---|
| `booking.confirmed` | Payment verified | Confirmation email + notification |
| `booking.cancelled` | Customer cancels | Cancellation email with refund detail |
| `refund.processed` | Razorpay accepts a refund | "Refund sent" email |
| `payment.verified` | Payment verified | Analytics record |

### Four design decisions to be ready for

**1. Publish ids, not documents.**

```js
await publish("booking.confirmed", { bookingId: booking._id.toString() });
```

The consumer re-reads current state. Serialising the whole document means the
consumer works from a snapshot that may already be stale by the time it runs.

**2. Partition key = booking id.**

Kafka guarantees ordering only *within* a partition. Keying by booking id puts
every event for one booking on the same partition, so `cancelled` can never be
processed before `confirmed` for that booking — while different bookings still
spread across partitions and process in parallel.

**3. Handlers must be idempotent.**

Kafka is **at-least-once**: a consumer restart before the offset is committed
replays the message. Re-sending an email is a minor annoyance. Re-issuing a
refund is not — which is why **the money movement stays in the request path**
and only its *notification* is event-driven. That boundary is deliberate.

**4. `fromBeginning: false`.**

A new consumer group starting from the beginning would replay the entire topic
and re-send confirmation emails for every historical booking. For side effects
that reach real people, starting at the end is the safe default.

### Failure handling

- **Publish fails** → falls through to inline execution. The side effect still
  happens; it just isn't decoupled.
- **A handler throws in the consumer** → logged, offset advances. Rethrowing
  makes kafkajs retry, and a deterministic failure (a dead email address) becomes
  a *poison message* that blocks the partition forever. Production would use a
  dead-letter topic after N attempts — worth naming as the known gap.
- **Malformed message** → skipped, not fatal. One bad byte must not block every
  message behind it.

---

## Verifying it works

```bash
curl http://localhost:5000/health
```

```json
{
  "status": "ok",
  "services": {
    "mongodb": "connected",
    "redis": "ready",
    "kafka": "ready"
  }
}
```

`disabled` means not configured. `failed` means configured but unreachable —
and the site still works in both cases.

**Prove the cache is working:**

```bash
docker exec -it viatrip-redis redis-cli
> KEYS *
1) "site:content"
2) "packages:list:all"
> TTL site:content
(integer) 3521
```

Then edit site content in the dashboard and run `KEYS *` again — `site:content`
is gone. That is invalidation, demonstrable in ten seconds.

---

## For your resume

You can now legitimately claim both. Suggested wording:

> Added a **Redis** caching layer for read-heavy content with explicit
> invalidation on write, and a **Kafka** event bus that moves transactional
> email and notifications off the request path — both designed to degrade
> gracefully, so the API runs unchanged when either is unavailable.

**Two warnings.**

First, only claim it after you have **run it once**. If you say "I used Kafka"
and cannot describe what a partition key does, that is worse than not
mentioning it.

Second, be ready for *"why did you need Kafka?"*. The strong answer includes
admitting it is not needed at your traffic — see the honest justification above.

---

## Quick reference

```bash
# Install the new dependencies (required either way)
cd server && npm install

# Start infrastructure
docker compose up -d
docker compose ps
docker compose down

# Run
cd server && npm run dev          # API
cd server && npm run consumer     # worker (only useful with Kafka)

# Inspect
curl http://localhost:5000/health
docker exec -it viatrip-redis redis-cli
# Kafka UI → http://localhost:8080
```

**Environment variables** (both blank = disabled, everything still works):

```
REDIS_URL=redis://localhost:6379
KAFKA_BROKERS=localhost:9092
```
