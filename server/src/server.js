import env from "./config/env.js";

import { connectDB } from "./config/db.js";
import { getRedis, closeRedis } from "./config/redis.js";
import { initKafkaProducer, closeKafka } from "./config/kafka.js";
import { verifyEmailTransport } from "./services/emailService.js";
import { autoAssignGuides } from "./services/guideService.js";
import {
  releaseAbandonedBookings,
  completeFinishedBookings,
} from "./services/bookingMaintenanceService.js";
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

/**
 * Return seats held by abandoned checkouts (unpaid after 30 min) so a closed
 * payment window doesn't permanently shrink a departure's availability.
 */
let sweeperRunning = false;
async function runSeatSweeper() {
  if (sweeperRunning) return;
  sweeperRunning = true;
  try {
    await releaseAbandonedBookings(30);
  } catch (err) {
    console.error("[seat-sweeper] error:", err.message);
  } finally {
    sweeperRunning = false;
  }
}

/**
 * Close out finished journeys and invite a review. Hourly is plenty — the
 * grace period is measured in hours, so nothing is time-critical here.
 */
let completionRunning = false;
async function runCompletionSweeper() {
  if (completionRunning) return;
  completionRunning = true;
  try {
    await completeFinishedBookings(12);
  } catch (err) {
    console.error("[completion-sweeper] error:", err.message);
  } finally {
    completionRunning = false;
  }
}

async function start() {
  await connectDB();

  // Log Resend health at boot (non-blocking) so email issues are visible early.
  verifyEmailTransport().catch(() => {});

  /**
   * Bring up Redis and Kafka if they are configured.
   *
   * Both are optional accelerators. `getRedis()` connects lazily in the
   * background and `initKafkaProducer()` resolves to null on failure — neither
   * can block or fail startup, so the API boots identically whether or not
   * they are present.
   */
  getRedis();
  await initKafkaProducer();

  const server = app.listen(env.port, () => {
    console.log(`[viatrip] API listening on http://localhost:${env.port}`);
    console.log(`[viatrip] env=${env.nodeEnv} · client=${env.clientUrl}`);
    console.log(
      `[viatrip] cache=${env.redis.url ? "redis" : "off"} · ` +
        `events=${env.kafka.brokers.length ? "kafka" : "inline"}`
    );
  });

  // Guide auto-assignment scheduler.
  runAutoAssign();
  setInterval(runAutoAssign, 15 * 60 * 1000).unref();

  // Abandoned-checkout seat reclaim.
  runSeatSweeper();
  setInterval(runSeatSweeper, 5 * 60 * 1000).unref();

  // Mark finished journeys complete + request reviews.
  runCompletionSweeper();
  setInterval(runCompletionSweeper, 60 * 60 * 1000).unref();

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`\n[viatrip] ${signal} received — shutting down…`);
    server.close(async () => {
      // Close the broker connections too, so Kafka doesn't wait out its
      // session timeout before rebalancing the consumer group.
      await Promise.allSettled([closeRedis(), closeKafka()]);
      process.exit(0);
    });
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
