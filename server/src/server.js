import dns from "node:dns";
// Force IPv4-first DNS resolution for the whole process. Some hosts (Render)
// have a broken outbound IPv6 route to Gmail's SMTP, causing ENETUNREACH.
// This makes every lookup (incl. nodemailer's) prefer the reachable IPv4 address.
dns.setDefaultResultOrder("ipv4first");

import env from "./config/env.js";
import { connectDB } from "./config/db.js";
import { verifyEmailTransport } from "./services/emailService.js";
import { autoAssignGuides } from "./services/guideService.js";
import app from "./app.js";

/**
 * Periodically auto-assign guides to bookings whose pickup is within 6 hours
 * and still have no guide. Runs every 15 min. On Render's free tier the server
 * sleeps when idle, so this only runs while awake — fine, since it also runs on
 * the next wake, and admins can assign manually anytime.
 */
let autoAssignRunning = false;
async function runAutoAssign() {
  if (autoAssignRunning) return;
  autoAssignRunning = true;
  try {
    await autoAssignGuides(6);
  } catch (err) {
    console.error("[auto-assign] error:", err.message);
  } finally {
    autoAssignRunning = false;
  }
}

async function start() {
  await connectDB();

  // Log SMTP health at boot (non-blocking) so email issues are visible early.
  verifyEmailTransport().catch(() => {});

  const server = app.listen(env.port, () => {
    console.log(`[viatrip] API listening on http://localhost:${env.port}`);
    console.log(`[viatrip] env=${env.nodeEnv} · client=${env.clientUrl}`);
  });

  // Guide auto-assignment scheduler.
  runAutoAssign();
  setInterval(runAutoAssign, 15 * 60 * 1000).unref();

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`\n[viatrip] ${signal} received — shutting down…`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  process.on("unhandledRejection", (err) => {
    console.error("[unhandledRejection]", err);
  });
  process.on("uncaughtException", (err) => {
    console.error("[uncaughtException]", err);
    process.exit(1);
  });
}

start();
