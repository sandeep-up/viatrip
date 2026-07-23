import mongoose from "mongoose";

const daySchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 1 },
    title: { type: String, required: true },
    body: { type: String, required: true },
  },
  { _id: false }
);

const hotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    stars: { type: Number, min: 1, max: 5, default: 3 },
    city: { type: String },
  },
  { _id: false }
);

const packageSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    title: { type: String, required: true, trim: true },

    destinations: [{ type: mongoose.Schema.Types.ObjectId, ref: "Destination", index: true }],

    heroImageUrl: { type: String, required: true },
    galleryImageUrls: [{ type: String }],

    summary: { type: String, required: true },
    highlights: [{ type: String }],

    duration: { type: String, required: true },   // human-readable ("3 Days · 2 Nights")
    nights: { type: Number, required: true, min: 0 },

    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    priceOnRequest: { type: Boolean, default: false }, // quote-based packages (no fixed price)
    currency: { type: String, default: "INR" },
    badge: { type: String, default: "" }, // e.g. Bestseller, New, Popular, Fully Customizable

    inclusions: [{ type: String }],
    exclusions: [{ type: String }],
    itinerary: [daySchema],
    hotels: [hotelSchema],
    meals: { type: String, default: "" },
    transportation: { type: String, default: "" },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    bookingCount: { type: Number, default: 0, min: 0 },

    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

packageSchema.index({ title: "text", summary: "text" });

const Package = mongoose.model("Package", packageSchema);
export default Package;
