import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import mongoose from "mongoose";

import env from "./config/env.js";
import { redisStatus } from "./config/redis.js";
import { kafkaStatus } from "./config/kafka.js";
import routes from "./routes/index.js";
import { razorpayWebhook } from "./controllers/webhookController.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";

const app = express();

// --- Security & infra middleware ---
app.set("trust proxy", 1);
app.use(helmet());

/**
 * CORS: allow the frontend origin(s). We accept, in order of preference:
 *   1. Any exact origin listed in CLIENT_URL (comma-separated), trailing slash
 *      tolerant — this is where you'll add your custom domain later.
 *   2. Any Vercel deployment of this project (`viatrip*.vercel.app`), so the
 *      production URL AND preview deploys work without extra config.
 *   3. localhost (any port) for local development.
 * Requests with no Origin header (curl, health checks, server-to-server) pass.
 */
const allowedOrigins = env.clientUrl
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true; // non-browser client
  const normalized = origin.replace(/\/+$/, "");
  if (allowedOrigins.includes(normalized)) return true;

  let host;
  try {
    host = new URL(normalized).hostname;
  } catch {
    return false;
  }
  if (/^viatrip[a-z0-9-]*\.vercel\.app$/i.test(host)) return true; // this project on Vercel
  if (host === "localhost" || host === "127.0.0.1") return true;   // local dev
  return false;
}

app.use(
  cors({
    origin: (origin, cb) =>
      isAllowedOrigin(origin) ? cb(null, true) : cb(new Error(`CORS blocked: ${origin}`)),
    credentials: true,
  })
);
/**
 * Razorpay webhook — MUST be mounted before express.json().
 *
 * The signature is an HMAC over the exact bytes Razorpay sent, so the body has
 * to stay a Buffer. Once express.json() parses and discards the raw bytes, the
 * signature can no longer be reproduced.
 */
app.post(
  "/api/v1/webhooks/razorpay",
  express.raw({ type: "application/json", limit: "1mb" }),
  razorpayWebhook
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

if (!env.isProd) app.use(morgan("dev"));

// Global rate limit — the auth & contact routers stack tighter limits on top.
app.use(
  "/api",
  rateLimit({
    windowMs: env.rateLimit.windowMinutes * 60 * 1000,
    max: env.rateLimit.maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Static — served for local Cloudinary fallback.
app.use("/uploads", express.static("uploads"));

/**
 * Health check.
 *
 * Reports each dependency separately, and treats Redis and Kafka as
 * "degraded" rather than "down" — the app is fully functional without them,
 * just slower and less decoupled. Only MongoDB failing makes this unhealthy.
 */
app.get("/health", (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;

  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? "ok" : "unhealthy",
    uptime: Math.floor(process.uptime()),
    services: {
      mongodb: dbUp ? "connected" : "disconnected",
      redis: redisStatus(),   // disabled | connecting | ready | failed
      kafka: kafkaStatus(),   // disabled | connecting | ready | failed
    },
    timestamp: new Date().toISOString(),
  });
});

// --- API ---
app.use("/api/v1", routes);

// --- 404 + error ---
app.use(notFound);
app.use(errorHandler);

export default app;
