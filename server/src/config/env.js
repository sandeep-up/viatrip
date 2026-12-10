import dotenv from "dotenv";

dotenv.config();

/**
 * Central config object. Values are read once at boot and re-exported
 * everywhere else — this keeps `process.env` reads confined to one file
 * and makes required-var validation explicit.
 */

const required = [
  "MONGO_URI",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
];

for (const key of required) {
  if (!process.env[key]) {
    // Fail fast on boot rather than at first request.
    console.error(`[env] Missing required env var: ${key}`);
    if (process.env.NODE_ENV === "production") process.exit(1);
  }
}

/**
 * AI provider config. "gemini" (Google — has a free tier) is the default;
 * "anthropic" (Claude) is the paid alternative.
 */
function aiConfig() {
  const provider = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  const defaults = { gemini: "gemini-3.8-flash", anthropic: "claude-opus-5-5" };
  const prefix = { gemini: "gemini", anthropic: "claude" };

  // Ignore an AI_MODEL that belongs to the other provider (e.g. a leftover
  // claude-* value after switching to Gemini) rather than failing every call.
  let model = (process.env.AI_MODEL || "").trim();
  if (!model || (prefix[provider] && !model.toLowerCase().startsWith(prefix[provider]))) {
    model = defaults[provider] || model;
  }

  return {
    provider,
    apiKey: provider === "anthropic" ? process.env.ANTHROPIC_API_KEY || "" : process.env.GEMINI_API_KEY || "",
    model,
    maxTokens: Number(process.env.AI_MAX_TOKENS) || 4000,
    timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 25_000,
    // Anthropic only:
    effort: process.env.AI_EFFORT || "low",
    refusalFallback: process.env.AI_REFUSAL_FALLBACK !== "false",
  };
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",

  // Public base URL of THIS server — used to build absolute URLs for locally
  // stored uploads when Cloudinary isn't configured.
  serverUrl: process.env.SERVER_URL || `http://localhost:${Number(process.env.PORT) || 5000}`,

  mongoUri: process.env.MONGO_URI,

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpires: process.env.JWT_ACCESS_EXPIRES || "15m",
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || "30d",
    cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || "ViaTrip <no-reply@viatrip.in>",
  },

  resend: {
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.RESEND_FROM || "ViaTrip <no-reply@viatrip.in>",
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    // Set this to the secret configured on the Razorpay webhook endpoint.
    // Without it the webhook route rejects every delivery (fail closed).
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
  },

  rateLimit: {
    windowMinutes: Number(process.env.RATE_LIMIT_WINDOW_MINUTES) || 15,
    maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 300,
  },

  /**
   * Redis — OPTIONAL. Caches read-heavy, rarely-changing data.
   * With no REDIS_URL the app runs exactly as before, just with more database
   * reads. Never make this required: a cache that can take the site down is
   * worse than no cache.
   */
  redis: {
    url: process.env.REDIS_URL || "",
    // Long TTL for site content — it changes weekly and is explicitly
    // invalidated the moment a manager saves.
    siteContentTtl: Number(process.env.CACHE_TTL_SITE) || 3600,
    // Shorter for the catalogue, which managers edit more often.
    catalogueTtl: Number(process.env.CACHE_TTL_CATALOGUE) || 300,
  },

  /**
   * AI travel assistant — OPTIONAL.
   * With no API key (or ASSISTANT_ENABLED=false) the chat endpoint answers 503
   * and the widget hides itself; nothing else on the site is affected.
   * The key is only ever read here and never sent to the client.
   */
  ai: aiConfig(),

  assistant: {
    enabled: process.env.ASSISTANT_ENABLED !== "false",
    anonPerMinute: Number(process.env.ASSISTANT_ANON_PER_MIN) || 8,
    anonPerDay: Number(process.env.ASSISTANT_ANON_PER_DAY) || 30,
    userPerDay: Number(process.env.ASSISTANT_USER_PER_DAY) || 60,
    // Hard ceiling across ALL callers per UTC day — a cost circuit-breaker
    // against abuse spread over many IPs.
    dailyMaxRequests: Number(process.env.ASSISTANT_DAILY_MAX_REQUESTS) || 2000,
  },

  /**
   * Kafka — OPTIONAL. Moves side effects (email, notifications, analytics)
   * off the request path. With no brokers configured, eventBus runs the same
   * handlers inline and behaviour is unchanged.
   */
  kafka: {
    brokers: (process.env.KAFKA_BROKERS || "")
      .split(",")
      .map((b) => b.trim())
      .filter(Boolean),
    clientId: process.env.KAFKA_CLIENT_ID || "viatrip-api",
    ssl: process.env.KAFKA_SSL === "true",
    username: process.env.KAFKA_USERNAME || "",
    password: process.env.KAFKA_PASSWORD || "",
    mechanism: process.env.KAFKA_MECHANISM || "plain",
  },
};

export default env;
