import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import Hotel from "../models/Hotel.js";
import { recomputeRatingForReview } from "../services/ratingService.js";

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

/** Public: approved reviews for a hotel (by slug). */
export const listHotelReviews = asyncHandler(async (req, res) => {
  const hotel = await Hotel.findOne({ slug: req.params.slug }).select("_id").lean();
  if (!hotel) throw ApiError.notFound("Hotel not found");

  const items = await Review.find({ hotel: hotel._id, status: "approved" })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json(ok(items));
});

/**
 * Customer: submit a review for a package OR a hotel.
 *
 * Gated on a COMPLETED booking the reviewer actually owns — that's what makes
 * these reviews trustworthy rather than drive-by ratings. Bookings reach
 * `completed` automatically once the journey ends (see the completion sweeper).
 */
export const submitReview = asyncHandler(async (req, res) => {
  const { packageId, hotelId, rating, title, body, images } = req.body;

  if (!packageId && !hotelId) {
    throw ApiError.badRequest("Tell us what you're reviewing.");
  }
  const isHotel = Boolean(hotelId);

  const completed = await Booking.findOne({
    user: req.user._id,
    status: "completed",
    ...(isHotel ? { hotel: hotelId } : { package: packageId }),
  })
    .populate("package", "title slug destinations")
    .populate("hotel", "name slug")
    .lean();

  if (!completed) {
    throw ApiError.forbidden(
      `You can only review a ${isHotel ? "hotel" : "package"} after completing a booking for it.`
    );
  }

  const existing = await Review.findOne({
    user: req.user._id,
    ...(isHotel ? { hotel: hotelId } : { package: packageId }),
  });
  if (existing) {
    throw ApiError.conflict(`You've already reviewed this ${isHotel ? "hotel" : "package"}.`);
  }

  const review = await Review.create({
    user: req.user._id,
    kind: isHotel ? "hotel" : "package",
    ...(isHotel ? { hotel: hotelId } : { package: packageId }),
    destination: isHotel ? undefined : completed.package?.destinations?.[0],
    booking: completed._id,
    authorName: req.user.name,
    authorAvatarUrl: req.user.avatarUrl || "",
    authorCity: req.body.city || "",
    packageTitle: isHotel ? completed.hotel?.name || "" : completed.package?.title || "",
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
 * Customer: what this user can review — completed bookings (tours AND stays)
 * they haven't reviewed yet. Powers the "Leave a review" list in the dashboard.
 */
export const listReviewablePackages = asyncHandler(async (req, res) => {
  const completed = await Booking.find({ user: req.user._id, status: "completed" })
    .populate("package", "title slug heroImageUrl")
    .populate("hotel", "name slug heroImageUrl")
    .lean();

  // Two id sets, because a user may review one hotel and one package and the
  // ids live on different fields.
  const mine = await Review.find({ user: req.user._id }).select("package hotel").lean();
  const reviewedPackages = new Set(mine.filter((r) => r.package).map((r) => r.package.toString()));
  const reviewedHotels = new Set(mine.filter((r) => r.hotel).map((r) => r.hotel.toString()));

  const pending = [];
  for (const b of completed) {
    if (b.kind === "hotel") {
      if (b.hotel && !reviewedHotels.has(b.hotel._id.toString())) {
        pending.push({
          booking: b._id,
          kind: "hotel",
          hotel: b.hotel,
          title: b.hotel.name,
          image: b.hotel.heroImageUrl,
        });
      }
    } else if (b.package && !reviewedPackages.has(b.package._id.toString())) {
      pending.push({
        booking: b._id,
        kind: "package",
        package: b.package,
        title: b.package.title,
        image: b.package.heroImageUrl,
      });
    }
  }

  res.json(ok(pending));
});

// --- Admin ---
export const listAllReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const items = await Review.find(filter)
    .populate("package", "title slug")
    .populate("hotel", "name slug")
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
  await recomputeRatingForReview(review);

  res.json(ok(review, "Review updated"));
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw ApiError.notFound();
  // Snapshot the target before deleting — afterwards there's nothing to read.
  const target = { kind: review.kind, package: review.package, hotel: review.hotel };
  await review.deleteOne();
  await recomputeRatingForReview(target);
  res.json(ok(null, "Review deleted"));
});
