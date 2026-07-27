import mongoose from "mongoose";

/**
 * Slot — a scheduled DEPARTURE of a package on a specific date with a finite
 * number of seats. This is what a customer actually books against.
 *
 * Seat accounting:
 *   capacity     — total seats offered for this departure
 *   seatsBooked  — reserved by confirmed AND in-flight (pending_payment) bookings
 * Seats are reserved atomically at booking creation (see bookingController) so
 * two concurrent checkouts can never oversell the last seat. Cancellations /
 * failed payments release seats with a $inc.
 *
 * Slots are website content — managed by the Website Manager, not Admin.
 */
const slotSchema = new mongoose.Schema(
  {
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Package",
      required: true,
      index: true,
    },

    date: { type: Date, required: true, index: true },

    capacity: { type: Number, required: true, min: 1 },
    seatsBooked: { type: Number, default: 0, min: 0 },

    // Optional per-departure price override (₹ per person). Falls back to the
    // package price when null.
    priceOverride: { type: Number, default: null, min: 0 },

    // Which pickup points this specific departure offers. Empty ⇒ use the
    // package-level list.
    pickupPoints: [{ type: mongoose.Schema.Types.ObjectId, ref: "PickupPoint" }],

    // open   — bookable
    // closed — manually closed by staff (not shown to customers)
    // A departure is treated as "sold out" purely from seat math, not status.
    status: { type: String, enum: ["open", "closed"], default: "open", index: true },

    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// One departure per package per date.
slotSchema.index({ package: 1, date: 1 }, { unique: true });

/** Seats still available for sale (never negative). */
slotSchema.virtual("seatsAvailable").get(function seatsAvailable() {
  return Math.max(this.capacity - this.seatsBooked, 0);
});

slotSchema.virtual("isSoldOut").get(function isSoldOut() {
  return this.seatsBooked >= this.capacity;
});

// Include virtuals when serialized to JSON / objects.
slotSchema.set("toJSON", { virtuals: true });
slotSchema.set("toObject", { virtuals: true });

const Slot = mongoose.model("Slot", slotSchema);
export default Slot;
