import mongoose from "mongoose";

/**
 * A bookable room category within a hotel.
 *
 * `code` is the stable identifier used by RoomInventory and by bookings — it
 * must not change once rooms have been sold, or historical inventory rows stop
 * matching. `totalRooms` is the physical count; live availability is derived by
 * subtracting the per-date booked counter in RoomInventory.
 */
const roomTypeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true }, // e.g. "deluxe-ac"
    name: { type: String, required: true, trim: true }, // e.g. "Deluxe AC Room"
    description: { type: String, default: "" },
    imageUrl: { type: String, default: "" },

    maxOccupancy: { type: Number, required: true, min: 1, default: 2 },
    bedType: { type: String, default: "" },     // "1 Queen Bed", "2 Twin Beds"
    sizeSqft: { type: Number, min: 0 },
    amenities: { type: [String], default: [] },

    pricePerNight: { type: Number, required: true, min: 0 },
    originalPricePerNight: { type: Number, min: 0 }, // for strike-through pricing

    totalRooms: { type: Number, required: true, min: 0, default: 0 },

    // Whether breakfast is bundled into pricePerNight.
    breakfastIncluded: { type: Boolean, default: false },

    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

/** A landmark near the hotel — for a pilgrimage site this is a key decider. */
const nearbySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    distanceKm: { type: Number, required: true, min: 0 },
    type: {
      type: String,
      enum: ["temple", "ghat", "station", "airport", "market", "other"],
      default: "other",
    },
  },
  { _id: false }
);

/** Refund slabs, same shape as Package.cancellationRules. */
const cancellationRuleSchema = new mongoose.Schema(
  {
    daysBefore: { type: Number, required: true, min: 0 },
    deductionType: { type: String, enum: ["percent", "fixed"], default: "percent" },
    deductionValue: { type: Number, required: true, min: 0 },
    label: { type: String, default: "" },
  },
  { _id: false }
);

/**
 * Hotel — a standalone, independently bookable stay.
 *
 * Distinct from the lightweight `hotels[]` snapshot embedded in Package, which
 * only names the hotels included in a tour. Packages can now reference real
 * Hotel documents via `hotelRefs`, so a hotel's details live in one place.
 */
const hotelSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    name: { type: String, required: true, trim: true },

    // Denormalized city/state so the city search is a single indexed query and
    // hotels can exist in cities that aren't full Destination documents yet.
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, required: true, trim: true },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
      default: null,
      index: true,
    },

    address: { type: String, required: true },
    pincode: { type: String, default: "" },
    geo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    mapEmbedUrl: { type: String, default: "" },

    starRating: { type: Number, min: 1, max: 5, default: 3, index: true },
    heroImageUrl: { type: String, required: true },
    galleryImageUrls: { type: [String], default: [] },

    summary: { type: String, required: true },
    description: { type: String, default: "" },
    highlights: { type: [String], default: [] },

    // Property-wide facilities: "Free WiFi", "Parking", "Power Backup", "Lift".
    amenities: { type: [String], default: [] },

    roomTypes: { type: [roomTypeSchema], default: [] },
    nearby: { type: [nearbySchema], default: [] },

    // --- Pilgrim-specific signals. These are what actually differentiate a
    // stay for ViaTrip's audience, so they're first-class fields, not tags. ---
    pureVegOnly: { type: Boolean, default: false },
    sattvicFoodAvailable: { type: Boolean, default: false },
    templeShuttleAvailable: { type: Boolean, default: false },
    walkingDistanceToTemple: { type: Boolean, default: false },

    // Free-form badges: "Budget", "Luxury", "Family Friendly", "Newly Renovated".
    tags: { type: [String], default: [] },

    checkInTime: { type: String, default: "12:00 PM" },
    checkOutTime: { type: String, default: "11:00 AM" },
    houseRules: { type: [String], default: [] },

    cancellationPolicy: { type: String, default: "" },
    cancellationRules: { type: [cancellationRuleSchema], default: [] },

    // Cached cheapest active room rate — lets the listing sort/filter by price
    // without unwinding roomTypes on every query. Recomputed on save.
    startingPrice: { type: Number, default: 0, min: 0, index: true },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    bookingCount: { type: Number, default: 0, min: 0 },

    isActive: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

hotelSchema.index({ name: "text", city: "text", summary: "text" });
// Drives the primary "hotels in <city>, cheapest first" browse query.
hotelSchema.index({ city: 1, isActive: 1, startingPrice: 1 });

/** Keep `startingPrice` in sync with the cheapest bookable room. */
function recomputeStartingPrice(doc) {
  const active = (doc.roomTypes || []).filter((r) => r.isActive !== false);
  doc.startingPrice = active.length ? Math.min(...active.map((r) => r.pricePerNight)) : 0;
}

hotelSchema.pre("save", function syncStartingPrice(next) {
  recomputeStartingPrice(this);
  next();
});

/**
 * Admin edits go through findOneAndUpdate, which skips the `save` hook — so the
 * cached price is recomputed here too. Without this, editing a room's rate
 * would leave the listing showing a stale "from ₹X".
 */
hotelSchema.pre("findOneAndUpdate", function syncOnUpdate(next) {
  const update = this.getUpdate() || {};
  const rooms = update.roomTypes || update.$set?.roomTypes;
  if (rooms) {
    const active = rooms.filter((r) => r.isActive !== false);
    const price = active.length ? Math.min(...active.map((r) => r.pricePerNight)) : 0;
    this.set("startingPrice", price);
  }
  next();
});

const Hotel = mongoose.model("Hotel", hotelSchema);
export default Hotel;
