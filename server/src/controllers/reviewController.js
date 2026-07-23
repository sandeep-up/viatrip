import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import { recomputePackageRating } from "../services/ratingService.js";

/**
 * Public: approved reviews for a package (by slug). Powers the reviews list
 * on the package/destination detail pages.
 */
export const listPackageReviews = asyncHandler(async (req, res) => {
  const pkg = await Package.findOne({ slug: req.params.slug }).select("_id").lean();
  if (!pkg) throw ApiError.notFound("Package not found");

  const items = await Review.find({ package: pkg._id, status: "approved" })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json(ok(items));
});

/**
 * Public: approved + featured reviews for the home "Testimonials" section.
 * Falls back to any approved reviews if none are explicitly featured.
 */
export const listFeaturedReviews = asyncHandler(async (_req, res) => {
  let items = await Review.find({ status: "approved", featured: true })
    .sort({ createdAt: -1 })
    .limit(9)
    .lean();
  if (items.length === 0) {
    items = await Review.find({ status: "approved" }).sort({ createdAt: -1 }).limit(9).lean();
  }
  res.json(ok(items));
});

/**
 * Customer: submit a review. Allowed ONLY if the user has a COMPLETED booking
 * for that package and hasn't already reviewed it.
 */
export const submitReview = asyncHandler(async (req, res) => {
  const { packageId, rating, title, body, images } = req.body;

  const completed = await Booking.findOne({
    user: req.user._id,
    package: packageId,
    status: "completed",
  })
    .populate("package", "title slug destinations")
    .lean();

  if (!completed) {
    throw ApiError.forbidden(
      "You can only review a package after completing a booking for it."
    );
  }

  const existing = await Review.findOne({ user: req.user._id, package: packageId });
  if (existing) throw ApiError.conflict("You've already reviewed this package.");

  const review = await Review.create({
    user: req.user._id,
    package: packageId,
    destination: completed.package?.destinations?.[0],
    booking: completed._id,
    authorName: req.user.name,
    authorAvatarUrl: req.user.avatarUrl || "",
    authorCity: req.body.city || "",
    packageTitle: completed.package?.title || "",
    rating,
    title,
    body,
    images: Array.isArray(images) ? images.slice(0, 5) : [],
    status: "pending",
  });

  res.status(201).json(ok(review, "Thank you! Your review is pending approval."));
});

/** Customer: their own reviews (any status). */
export const listMyReviews = asyncHandler(async (req, res) => {
  const items = await Review.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json(ok(items));
});

/**
 * Customer: packages this user can review — completed bookings whose package
 * they haven't reviewed yet. Powers the "Leave a review" list in the dashboard.
 */
export const listReviewablePackages = asyncHandler(async (req, res) => {
  const completed = await Booking.find({ user: req.user._id, status: "completed" })
    .populate("package", "title slug heroImageUrl")
    .lean();

  const reviewed = new Set(
    (await Review.find({ user: req.user._id }).select("package").lean()).map((r) =>
      r.package.toString()
    )
  );

  const pending = completed
    .filter((b) => b.package && !reviewed.has(b.package._id.toString()))
    .map((b) => ({ booking: b._id, package: b.package }));

  res.json(ok(pending));
});

// --- Admin ---
export const listAllReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const items = await Review.find(filter)
    .populate("package", "title slug")
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  res.json(ok(items));
});

export const moderateReview = asyncHandler(async (req, res) => {
  const { status, featured } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound();

  if (status && ["pending", "approved", "rejected"].includes(status)) {
    review.status = status;
  }
  if (typeof featured === "boolean") review.featured = featured;
  await review.save();

  // Any change to approval affects the derived rating — recompute.
  await recomputePackageRating(review.package);

  res.json(ok(review, "Review updated"));
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound();
  const pkgId = review.package;
  await review.deleteOne();
  await recomputePackageRating(pkgId);
  res.json(ok(null, "Review deleted"));
});
