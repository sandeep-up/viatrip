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

    // What is being reviewed. Mirrors Booking.kind so a stay and a tour share
    // one moderation queue, one rating pipeline and one public feed.
    kind: { type: String, enum: ["package", "hotel"], default: "package", required: true, index: true },

    // Each is required only for its own kind — enforced in the hook below.
    package: { type: mongoose.Schema.Types.ObjectId, ref: "Package", index: true },
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", index: true },

    destination: { type: mongoose.Schema.Types.ObjectId, ref: "Destination", index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },

    // Denormalized author snapshot for the public reviews feed.
    authorName: { type: String, required: true },
    authorAvatarUrl: { type: String, default: "" },
    authorCity: { type: String, default: "" },
    // Name of whatever was reviewed (package title or hotel name), so the
    // testimonials feed renders without a populate.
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

/** `package` / `hotel` are each required only for their own kind. */
reviewSchema.pre("validate", function requireKindTarget(next) {
  if (this.kind === "hotel" && !this.hotel) {
    return next(new Error("A hotel review requires a hotel."));
  }
  if (this.kind === "package" && !this.package) {
    return next(new Error("A package review requires a package."));
  }
  next();
});

// One review per user per package / per hotel. Sparse so the unused reference
// (null for the other kind) doesn't collide across every review of that kind —
// without `sparse`, a second hotel review would clash on package:null.
reviewSchema.index({ user: 1, package: 1 }, { unique: true, sparse: true });
reviewSchema.index({ user: 1, hotel: 1 }, { unique: true, sparse: true });

const Review = mongoose.model("Review", reviewSchema);
export default Review;
