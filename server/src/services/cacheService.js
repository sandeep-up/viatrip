import { getRedis, isRedisReady } from "../config/redis.js";

/**
 * Caching layer.
 *
 * Implements the **cache-aside** pattern: the application asks the cache
 * first, and on a miss computes the value and stores it. The alternative
 * (write-through) would couple every database write to the cache; cache-aside
 * keeps the cache an optional layer that can be removed without touching the
 * business logic.
 *
 * WHAT IS CACHED AND WHY:
 *
 *   site:content   — read on EVERY page load, changed maybe weekly by a
 *                    manager. The clearest possible cache case: extremely high
 *                    read-to-write ratio.
 *   packages:*     — the catalogue listing, read constantly, written rarely.
 *   hotels:*       — same.
 *
 * WHAT IS DELIBERATELY NOT CACHED:
 *
 *   Anything to do with inventory (seats, rooms), bookings, or payments.
 *   Serving a stale seat count would let two people book the last seat — the
 *   exact failure the atomic reservation logic exists to prevent. A cache in
 *   front of inventory would quietly reintroduce the bug.
 *
 * Every function here fails silently. A cache error must never surface to a
 * user; the worst case is a slower request.
 */

/** Default lifetime. Short enough that a missed invalidation self-heals. */
const DEFAULT_TTL_SECONDS = 300; // 5 minutes

export async function cacheGet(key) {
  if (!isRedisReady()) return null;

  try {
    const raw = await getRedis().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // treat any failure as a miss
  }
}

export async function cacheSet(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
  if (!isRedisReady()) return false;

  try {
    // EX sets an expiry, so a key we forget to invalidate still goes stale and
    // disappears rather than being served forever.
    await getRedis().set(key, JSON.stringify(value), "EX", ttlSeconds);
    return true;
  } catch {
    return false;
  }
}

export async function cacheDel(key) {
  if (!isRedisReady()) return false;

  try {
    await getRedis().del(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * Delete every key under a prefix, e.g. all cached package listings.
 *
 * Uses SCAN, not KEYS. `KEYS *` blocks the entire Redis server while it walks
 * the keyspace — on a busy instance that is a self-inflicted outage. SCAN
 * walks in small batches and lets other commands interleave.
 */
export async function cacheInvalidatePrefix(prefix) {
  if (!isRedisReady()) return 0;

  try {
    const redis = getRedis();
    let cursor = "0";
    let removed = 0;

    do {
      const [next, keys] = await redis.scan(cursor, "MATCH", `${prefix}*`, "COUNT", 100);
      cursor = next;

      if (keys.length > 0) {
        await redis.del(...keys);
        removed += keys.length;
      }
    } while (cursor !== "0");

    return removed;
  } catch {
    return 0;
  }
}

/**
 * Cache-aside in one call: return the cached value, or compute it and store it.
 *
 *   const packages = await cacheWrap("packages:featured", 600, () =>
 *     Package.find({ isFeatured: true }).lean()
 *   );
 *
 * If Redis is down this degrades to simply calling `compute()` — the caller
 * cannot tell the difference apart from the response time.
 */
export async function cacheWrap(key, ttlSeconds, compute) {
  const hit = await cacheGet(key);
  if (hit !== null) return hit;

  const value = await compute();

  // Don't cache empty results: an empty catalogue is usually a transient state
  // (mid-seed, mid-deploy) and caching it would make the site look broken for
  // the full TTL.
  if (value !== null && value !== undefined) {
    const isEmpty = Array.isArray(value) ? value.length === 0 : false;
    if (!isEmpty) await cacheSet(key, value, ttlSeconds);
  }

  return value;
}

/** Namespaced key builders, so key formats live in one place. */
export const cacheKeys = {
  siteContent: () => "site:content",
  packageList: (query) => `packages:list:${stableKey(query)}`,
  packageDetail: (slug) => `packages:detail:${slug}`,
  hotelList: (query) => `hotels:list:${stableKey(query)}`,
  hotelDetail: (slug) => `hotels:detail:${slug}`,
  hotelCities: () => "hotels:cities",
  destinationList: () => "destinations:list",
};

export const cachePrefixes = {
  packages: "packages:",
  hotels: "hotels:",
  destinations: "destinations:",
  site: "site:",
};

/**
 * Turn a query object into a stable cache key.
 *
 * Keys are SORTED. `{a:1,b:2}` and `{b:2,a:1}` describe the same query, and
 * without sorting they would produce two different keys — halving the hit rate
 * for no reason.
 */
function stableKey(query = {}) {
  const entries = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`);

  return entries.length ? entries.join("&") : "all";
}
