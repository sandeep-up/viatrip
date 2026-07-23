import mongoose from "mongoose";
import Review from "../models/Review.js";
import Package from "../models/Package.js";
import Destination from "../models/Destination.js";

/**
 * Recompute a package's average rating + review count from its APPROVED
 * reviews, then write the result back onto the package. Called whenever a
 * review is approved, rejected, or deleted — so the numbers on the site are
 * always derived, never hardcoded.
 */
export async function recomputePackageRating(packageId) {
  const pkgId = new mongoose.Types.ObjectId(packageId);

  const [agg] = await Review.aggregate([
    { $match: { package: pkgId, status: "approved" } },
    {
      $group: {
        _id: "$package",
        avg: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const rating = agg ? Math.round(agg.avg * 10) / 10 : 0;
  const reviewCount = agg ? agg.count : 0;

  await Package.updateOne({ _id: pkgId }, { rating, reviewCount });

  // Roll the package's destinations up too so destination cards stay accurate.
  const pkg = await Package.findById(pkgId).select("destinations").lean();
  if (pkg?.destinations?.length) {
    await Promise.all(pkg.destinations.map((d) => recomputeDestinationRating(d)));
  }

  return { rating, reviewCount };
}

/**
 * A destination's rating is the average of its active packages' ratings
 * (weighted by each package's review count), plus the total review count
 * across those packages.
 */
export async function recomputeDestinationRating(destinationId) {
  const destId = new mongoose.Types.ObjectId(destinationId);

  const [agg] = await Package.aggregate([
    { $match: { destinations: destId, isActive: true, reviewCount: { $gt: 0 } } },
    {
      $group: {
        _id: null,
        weightedSum: { $sum: { $multiply: ["$rating", "$reviewCount"] } },
        totalReviews: { $sum: "$reviewCount" },
      },
    },
  ]);

  const reviewCount = agg?.totalReviews ?? 0;
  const rating = reviewCount > 0 ? Math.round((agg.weightedSum / reviewCount) * 10) / 10 : 0;

  await Destination.updateOne({ _id: destId }, { rating, reviewCount });
  return { rating, reviewCount };
}
