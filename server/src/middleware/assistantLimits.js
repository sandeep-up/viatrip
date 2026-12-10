import rateLimit from "express-rate-limit";
import env from "../config/env.js";

/**
 * Abuse and cost controls for the AI assistant. Stacked in front of the chat
 * route, after optionalAuth has (maybe) set req.user:
 *
 *   anonymous  → per-IP burst limit + per-IP daily limit
 *   signed in  → per-user daily limit
 *   everyone   → global daily cap (cost circuit-breaker)
 *
 * These use express-rate-limit's in-memory store: correct for a single API
 * instance. If the API is ever scaled horizontally, move them to a shared
 * (Redis) store.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const limitHandler = (message) => (_req, res, _next, options) =>
  res.status(options.statusCode).json({ success: false, code: "ASSISTANT_LIMIT", message });

export function createAssistantLimiters(cfg = env.assistant) {
  const anonBurst = rateLimit({
    windowMs: 60 * 1000,
    max: cfg.anonPerMinute,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => Boolean(req.user),
    handler: limitHandler("You're sending messages a little fast. Please wait a moment and try again."),
  });

  const anonDaily = rateLimit({
    windowMs: DAY_MS,
    max: cfg.anonPerDay,
    standardHeaders: false,
    legacyHeaders: false,
    skip: (req) => Boolean(req.user),
    handler: limitHandler(
      "You've reached today's limit for guest planning messages. Sign in to continue, or contact our team directly."
    ),
  });

  const userDaily = rateLimit({
    windowMs: DAY_MS,
    max: cfg.userPerDay,
    standardHeaders: false,
    legacyHeaders: false,
    skip: (req) => !req.user,
    keyGenerator: (req) => `user:${req.user._id}`,
    handler: limitHandler(
      "You've reached today's trip-planner limit. Please continue tomorrow, or contact our team for help."
    ),
  });

  // Global daily cap, reset at UTC midnight.
  let day = "";
  let count = 0;
  const globalDaily = (_req, res, next) => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      count = 0;
    }
    if (count >= cfg.dailyMaxRequests) {
      return res.status(503).json({
        success: false,
        code: "ASSISTANT_BUSY",
        message: "The trip planner is resting for today. Please contact our team directly — we're happy to help.",
      });
    }
    count += 1;
    next();
  };

  return [anonBurst, anonDaily, userDaily, globalDaily];
}
