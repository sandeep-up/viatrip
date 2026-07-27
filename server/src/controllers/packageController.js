import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Package from "../models/Package.js";
import Destination from "../models/Destination.js";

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

  const [items, total] = await Promise.all([
    Package.find(filter)
      .select("slug title heroImageUrl duration nights price originalPrice priceOnRequest badge rating reviewCount summary highlights isFeatured")
      .sort({ isFeatured: -1, bookingCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(perPage)
      .lean(),
    Package.countDocuments(filter),
  ]);

  res.json(ok({ items, total, page: Number(page), perPage }));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const doc = await Package.findOne({ slug: req.params.slug, isActive: true })
    .populate("destinations", "slug name state heroImageUrl")
    .populate("pickupPoints", "name city address reportingTime mapUrl")
    .lean();
  if (!doc) throw ApiError.notFound("Package not found");
  res.json(ok(doc));
});

// --- Admin ---
export const create = asyncHandler(async (req, res) => {
  const doc = await Package.create(req.body);
  res.status(201).json(ok(doc, "Package created"));
});

export const update = asyncHandler(async (req, res) => {
  const doc = await Package.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw ApiError.notFound();
  res.json(ok(doc, "Package updated"));
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Package.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!doc) throw ApiError.notFound();
  res.json(ok(null, "Package archived"));
});
