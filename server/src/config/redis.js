import Redis from "ioredis";

import env from "./env.js";

/**
 * Redis connection.
 *
 * DESIGN RULE: Redis is an ACCELERATOR, never a dependency. If REDIS_URL is
 * absent or the server is unreachable, the application must keep working —
 * every cache read simply misses and falls through to MongoDB.
 *
 * That rule exists because the production deployment (Render free tier) has no
 * Redis. Making it required would mean this feature could not ship without
 * paying for an add-on, and a cache that takes the site down when it fails is
 * worse than no cache at all.
 */

let client = null;
let status = "disabled"; // disabled | connecting | ready | failed

export function getRedis() {
  // Not configured — the caller will fall through to the database.
  if (!env.redis.url) return null;

  if (client) return client;

  client = new Redis(env.redis.url, {
    /**
     * Fail fast rather than queueing.
     *
     * By default ioredis buffers commands while offline and retries forever.
     * For a cache that is exactly wrong: a request would hang waiting for a
     * cache lookup that will never succeed. These options make an unavailable
     * Redis behave like a cache miss instead of a hang.
     */
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: 3000,

    retryStrategy(times) {
      // Back off, then give up. A cache is not worth reconnecting forever.
      if (times > 5) return null;
      return Math.min(times * 500, 3000);
    },
  });

  status = "connecting";

  client.on("ready", () => {
    status = "ready";
    console.log("[redis] connected");
  });

  client.on("error", (err) => {
    // Log once per state change, not per failed command — a down Redis would
    // otherwise flood the logs with one line per request.
    if (status !== "failed") {
      status = "failed";
      console.warn(`[redis] unavailable (${err.message}) — running without cache`);
    }
  });

  client.on("end", () => {
    status = "failed";
  });

  return client;
}

/** Is Redis actually usable right now? */
export const isRedisReady = () => status === "ready";

export const redisStatus = () => status;

export async function closeRedis() {
  if (client) {
    await client.quit().catch(() => {});
    client = null;
    status = "disabled";
  }
}
