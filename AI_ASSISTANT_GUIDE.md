# AI Trip Planner ("Yatra Guide")

A conversational spiritual-travel consultant on the public site. Visitors describe a rough idea ("Ayodhya and Varanasi in 4 days with my parents"); the assistant asks only the follow-ups it needs, suggests a realistic preliminary itinerary, recommends **existing** ViaTrip packages and partner hotels, and hands off to the normal package page / booking flow.

## How it works

```
Floating widget (client/src/components/assistant)
   └─ POST /api/v1/assistant/chat  { messages: last ≤12 turns, page? }
        optionalAuth → rate limits → Joi validation
        assistantService: AI model (Gemini by default) + read-only tools (≤4 rounds)
           tools → catalogService → Package / Destination / Hotel / SiteContent (active only, fixed projections)
        structured JSON answer → slugs checked against tool results → cards built from the DB
```

- **Source of truth is the database.** Packages, prices, inclusions and services come from what Website Managers maintain in the admin panel. New packages (e.g. a future "Ram Van Gaman" or "Jyotirlinga" package) are picked up automatically, with no code change.
- **No invented data.** Prices, links and package cards are built server-side from the DB; a slug the model didn't get from a tool in that turn is dropped. Itineraries are labelled *suggested*, not confirmed.
- **No booking inside the chat.** "View package" → `/packages/:slug`, "Book now" → `/book/:slug` (existing login, departures, payment and availability checks).
- **Nothing stored.** The conversation lives in the browser tab only; refresh starts a new chat.
- **The site keeps working without it.** No API key or `ASSISTANT_ENABLED=false` → the widget hides itself.

## Setup

The assistant runs on **Google Gemini's free tier** by default. Claude (Anthropic, paid) is also supported.

1. Go to https://aistudio.google.com, sign in with a Google account and click **Get API key**. No card is needed for the free tier.
2. On the API host (Render), set `GEMINI_API_KEY`. `AI_PROVIDER` already defaults to `gemini`.
3. Redeploy the API. The client needs no new variables.

| Variable | Default | Purpose |
|---|---|---|
| `AI_PROVIDER` | `gemini` | `gemini` (free tier) or `anthropic` (paid). |
| `GEMINI_API_KEY` | — | Server-side secret for Gemini. Blank = assistant disabled. |
| `ANTHROPIC_API_KEY` | — | Only when `AI_PROVIDER=anthropic`. |
| `AI_MODEL` | `gemini-3.8-flash` / `claude-opus-5-5` | Any model ID of the chosen provider. |
| `AI_MAX_TOKENS` | `4000` | Output cap per model call. |
| `AI_TIMEOUT_MS` | `25000` | Per-call timeout. |
| `AI_EFFORT` | `low` | Anthropic only. |
| `AI_REFUSAL_FALLBACK` | `true` | Anthropic only. |
| `ASSISTANT_ENABLED` | `true` | Kill switch. |
| `ASSISTANT_ANON_PER_MIN` | `8` | Guest messages per IP per minute. |
| `ASSISTANT_ANON_PER_DAY` | `30` | Guest messages per IP per day. |
| `ASSISTANT_USER_PER_DAY` | `60` | Signed-in user messages per day. |
| `ASSISTANT_DAILY_MAX_REQUESTS` | `2000` | All callers combined per UTC day. |

### Free-tier notes

- Google's free tier has per-minute and per-day request limits. When they're hit, visitors see "The trip planner is busy right now", and the rest of the site is unaffected. One visitor message can use up to 5 model calls (tool lookups), so set `ASSISTANT_DAILY_MAX_REQUESTS` below your daily free quota divided by about 3.
- On the free tier Google may use prompts and responses to improve its products. The assistant only sends trip questions and catalogue text, but you may want to mention this in the privacy policy. Moving to Google's paid tier removes that.
- If `gemini-3.8-flash` is ever retired, set `AI_MODEL` to the current Flash model listed in Google AI Studio.

### Verify after deploy

```bash
curl -s https://<your-api>/api/v1/assistant/status
```

```bash
curl -s -X POST https://<your-api>/api/v1/assistant/chat -H 'content-type: application/json' -d '{"messages":[{"role":"user","content":"I have 3 days. Where should I go?"}]}'
```

## Security notes

- API keys read only in `server/src/config/env.js` (Gemini's goes in a request header, never the URL); never sent to the browser; provider errors are logged server-side and replaced with friendly messages.
- Input: ≤12 turns, ≤1,000 chars per user message, ≤32 KB body, roles limited to `user`/`assistant`, unknown fields stripped, control characters removed.
- Prompt injection: the model has only read-only tools; DB text is stripped of markup and passed as JSON data; the system prompt treats tool content as data; replies are rendered as plain text (no HTML, no model-generated links).
- Rate limits use an in-memory store (correct for one API instance). If you scale to several instances, move them to a shared Redis store.

## Tests

```bash
cd server && npm test
```

Unit and HTTP tests use in-memory fixtures and a scripted fake provider, so they need no database, network or API key.
