import mongoose from "mongoose";

const placeSchema = new mongoose.Schema(
  { name: { type: String, required: true }, body: { type: String, required: true } },
  { _id: false }
);

const templeSchema = new mongoose.Schema(
  { name: { type: String, required: true }, note: { type: String, default: "" } },
  { _id: false }
);

const destinationSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    name: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    tagline: { type: String, required: true },
    summary: { type: String, required: true },

    heroImageUrl: { type: String, required: true },
    galleryImageUrls: [{ type: String }],

    highlights: [{ type: String }],
    intro: [{ type: String }],

    placesToVisit: [placeSchema],
    temples: [templeSchema],

    mapEmbedUrl: { type: String },
    bestTimeToVisit: { type: String },
    gettingThere: { type: String },
    tips: [{ type: String }],

    startingFromPrice: { type: Number, required: true, min: 0 },
    typicalDuration: { type: String, required: true },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },

    isActive: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

destinationSchema.index({ name: "text", tagline: "text", summary: "text" });

const Destination = mongoose.model("Destination", destinationSchema);
export default Destination;
