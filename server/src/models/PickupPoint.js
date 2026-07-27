import mongoose from "mongoose";

/**
 * PickupPoint — a reusable boarding location a traveller can be picked up from.
 *
 * These are website content (managed by the Website Manager, not Admin) and are
 * attached to packages / departure slots. A booking references exactly one.
 *
 * Kept as a first-class collection (not embedded) so the same physical point
 * ("Varanasi Junction, Gate 2") can be reused across many packages and edited
 * in one place.
 */
const pickupPointSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, index: true },
    address: { type: String, default: "", trim: true, maxlength: 300 },
    landmark: { type: String, default: "", trim: true, maxlength: 160 },

    // Default reporting time shown to travellers (free text, e.g. "06:30 AM").
    reportingTime: { type: String, default: "" },

    // A shareable Google Maps link and optional coordinates for a live map pin.
    mapUrl: { type: String, default: "" },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },

    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

pickupPointSchema.index({ city: 1, name: 1 });

const PickupPoint = mongoose.model("PickupPoint", pickupPointSchema);
export default PickupPoint;
