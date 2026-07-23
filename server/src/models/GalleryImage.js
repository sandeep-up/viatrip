import mongoose from "mongoose";

/**
 * A single gallery image. Grouped into albums by the `album` string.
 * `order` controls display sequence within an album (ascending).
 */
const galleryImageSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },   // Cloudinary URL
    publicId: { type: String },                   // Cloudinary public_id (for deletion)
    caption: { type: String, default: "" },
    album: { type: String, default: "General", index: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

galleryImageSchema.index({ album: 1, order: 1 });

const GalleryImage = mongoose.model("GalleryImage", galleryImageSchema);
export default GalleryImage;
