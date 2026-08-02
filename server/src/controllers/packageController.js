import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Package from "../models/Package.js";
import Destination from "../models/Destination.js";
import env from "../config/env.js";
import {
  cacheWrap,
  cacheInvalidatePrefix,
  cacheKeys,
  cachePrefixes,
} from "../services/cacheService.js";

/**
 * Clear every cached package view.
 *
 * A prefix wipe rather than surgical deletion: one package changing can affect
 * many cached listings (the "all" page, its destination's page, the featured
 * set, several duration filters). Working out exactly which keys are affected
 * is error-prone, and getting it wrong leaves stale data on a page nobody
 * thought to check. Wiping the namespace is cheap here — these keys are
 * rebuilt by the next request — and it is always correct.
 */
async function invalidatePackages() {
  await cacheInvalidatePrefix(cachePrefixes.packages);
}

/**
 * Public list endpoint with query-driven filtering.
 * Supported filters (all optional):
 *   ?destination=<slug>   → package covers this destination
 *   ?duration=2-3|4-5|6-8|9+
 *   ?featured=true
 *   ?limit / ?page
 */
const durationBuckets = {
  "2-3": { $lte: 2 },
  "4-5": { $gte: 3, $lte: 4 },
  "6-8": { $gte: 5, $lte: 7 },
  "9+":  { $gte: 8 },
};

export const list = asyncHandler(async (req, res) => {
  const { destination, duration, featured, limit = 24, page = 1 } = req.query;
  const filter = { isActive: true };

  if (destination) {
    const d = await Destination.findOne({ slug: destination }).select("_id").lean();
    if (!d) return res.json(ok({ items: [], total: 0, page: 1 }));
    filter.destinations = d._id;
  }
  if (duration && durationBuckets[duration]) filter.nights = durationBuckets[duration];
  if (featured === "true") filter.isFeatured = true;

  const perPage = Math.min(Number(limit), 50);
  const skip = (Math.max(Number(page), 1) - 1) * perPage;

  // The cache key includes every filter, so /packages?featured=true and
  // /packages?destination=varanasi are stored separately rather than one
  // overwriting the other.
  const payload = await cacheWrap(
    cacheKeys.packageList({ destination, duration, featured, limit: perPage, page }),
    env.redis.catalogueTtl,
    async () => {
      const [items, total] = await Promise.all([
        Package.find(filter)
          .select("slug title heroImageUrl duration nights price originalPrice priceOnRequest badge rating reviewCount summary highlights isFeatured")
          .sort({ isFeatured: -1, bookingCount: -1, createdAt: -1 })
          .skip(skip)
          .limit(perPage)
          .lean(),
        Package.countDocuments(filter),
      ]);

      return { items, total, page: Number(page), perPage };
    }
  );

  res.json(ok(payload));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const doc = await cacheWrap(
    cacheKeys.packageDetail(req.params.slug),
    env.redis.catalogueTtl,
    () =>
      Package.findOne({ slug: req.params.slug, isActive: true })
        .populate("destinations", "slug name state heroImageUrl")
        .populate("pickupPoints", "name city address reportingTime mapUrl")
        .lean()
  );

  if (!doc) throw ApiError.notFound("Package not found");
  res.json(ok(doc));
});

// --- Manager ---
// Every write clears the package namespace, so the next read rebuilds it.

export const create = asyncHandler(async (req, res) => {
  const doc = await Package.create(req.body);
  await invalidatePackages();
  res.status(201).json(ok(doc, "Package created"));
});

export const update = asyncHandler(async (req, res) => {
  const doc = await Package.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw ApiError.notFound();
  await invalidatePackages();
  res.json(ok(doc, "Package updated"));
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Package.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!doc) throw ApiError.notFound();
  await invalidatePackages();
  res.json(ok(null, "Package archived"));
});
