import mongoose from "mongoose";

/**
 * Customer review of a package.
 *
 * Workflow: a review can only be created by a user with a COMPLETED booking
 * for that package. New reviews start as `pending`; an admin approves
 * (`approved`) or rejects (`rejected`). Only `approved` reviews are shown
 * publicly and counted toward the package's average rating.
 *
 * Author name / avatar / destination are denormalized at creation so the
 * public reviews list is a single query with no populate needed.
 */
const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: "Package", required: true, index: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: "Destination", index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },

    // Denormalized author snapshot for the public reviews feed.
    authorName: { type: String, required: true },
    authorAvatarUrl: { type: String, default: "" },
    authorCity: { type: String, default: "" },
    packageTitle: { type: String, default: "" },

    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, required: true, maxlength: 2000 },
    images: { type: [String], default: [] }, // optional Cloudinary URLs

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },

    // Shown in the home "Testimonials" section when true (admin-curated).
    featured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// A user can only leave one review per package.
reviewSchema.index({ user: 1, package: 1 }, { unique: true });

const Review = mongoose.model("Review", reviewSchema);
export default Review;
