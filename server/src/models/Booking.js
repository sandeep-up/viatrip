import mongoose from "mongoose";
import crypto from "node:crypto";

const passengerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    age: { type: Number, required: true, min: 0, max: 120 },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
  },
  { _id: false }
);

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, default: "" },
    phone: { type: String, default: "" },
    relation: { type: String, default: "" },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    // Human-readable reference shown to the user in emails & invoices.
    reference: { type: String, unique: true, index: true },

    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    /**
     * What was booked. Both kinds share this collection deliberately: payment,
     * cancellation, the refund engine and the audit trail then work identically
     * for tours and stays, with no duplicated money logic.
     */
    kind: {
      type: String,
      enum: ["package", "hotel"],
      default: "package",
      required: true,
      index: true,
    },

    // Required only for tour bookings — see the validator below.
    package: { type: mongoose.Schema.Types.ObjectId, ref: "Package", index: true },

    // --- Hotel stay (kind === "hotel") ---
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", index: true, default: null },
    stay: {
      roomCode: { type: String, default: "" },
      roomName: { type: String, default: "" },
      checkIn: { type: Date, default: null },
      checkOut: { type: Date, default: null },
      nights: { type: Number, default: 0, min: 0 },
      rooms: { type: Number, default: 0, min: 0 },
      guests: { type: Number, default: 0, min: 0 },
      // Mirrors `seatsReserved`: guards against double-releasing room inventory.
      roomsReserved: { type: Boolean, default: false },
    },

    // Tour guide assigned to attend this booking (admin/manager assigns).
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },

    // The departure this booking is seated on. Nullable for legacy / free-date
    // bookings made before slots existed.
    slot: { type: mongoose.Schema.Types.ObjectId, ref: "Slot", index: true, default: null },

    // How many seats this booking holds on the slot (== passengers.length).
    // Stored explicitly so seat release on cancel is exact even if passengers
    // are edited later.
    seats: { type: Number, default: 0, min: 0 },

    // Whether the seats reserved on `slot` are currently counted against it.
    // Flipped to false when released (cancel / refund / failed payment) so a
    // double-release can never double-decrement.
    seatsReserved: { type: Boolean, default: false },

    /**
     * For a tour this is the departure date; for a stay it mirrors
     * `stay.checkIn`. Keeping one canonical date means the refund engine (which
     * measures days-to-departure) needs no special-casing per kind.
     */
    travelDate: { type: Date, required: true },

    // Per-traveller details are collected for tours; stays capture a guest count.
    passengers: {
      type: [passengerSchema],
      validate: {
        validator(v) {
          return this.kind === "hotel" || (v && v.length >= 1);
        },
        message: "At least one passenger is required.",
      },
    },

    // Boarding point + trip preferences.
    pickupPoint: { type: mongoose.Schema.Types.ObjectId, ref: "PickupPoint", default: null },
    roomPreference: { type: String, default: "" }, // e.g. Standard / Deluxe / Twin
    mealPreference: { type: String, default: "" }, // e.g. Sattvic / Veg / Jain

    contact: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
    },

    emergencyContact: { type: emergencyContactSchema, default: () => ({}) },

    // Applied discount code snapshot (null when none).
    coupon: {
      code: { type: String, default: null },
      couponId: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon", default: null },
    },

    // Snapshotted at booking time so past invoices stay stable when the
    // package price changes later.
    priceSnapshot: {
      // Tour: price per traveller. Stay: nightly room rate. Both are "the unit
      // rate that was multiplied up", so the invoice renders from one field.
      pricePerPerson: { type: Number, required: true, min: 0 },
      // Tour: traveller count. Stay: room-nights (rooms × nights).
      passengers: { type: Number, required: true, min: 1 },
      subtotal: { type: Number, required: true, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      taxes: { type: Number, default: 0, min: 0 },
      total: { type: Number, required: true, min: 0 },
      currency: { type: String, default: "INR" },
    },

    status: {
      type: String,
      enum: ["pending_payment", "confirmed", "completed", "cancelled", "refunded"],
      default: "pending_payment",
      index: true,
    },

    payment: {
      provider: { type: String, enum: ["razorpay"], default: "razorpay" },
      orderId: { type: String, index: true },
      paymentId: { type: String, index: true },
      signature: { type: String },
      status: {
        type: String,
        enum: ["created", "paid", "failed", "refunded"],
        default: "created",
      },
      paidAt: { type: Date },
    },

    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// Auto-generate a friendly reference like `VT-2K7F9L`.
bookingSchema.pre("save", function assignReference(next) {
  if (!this.reference) {
    this.reference = "VT-" + crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
  }
  next();
});

/**
 * `package` and `hotel` are each required only for their own kind, which a
 * plain `required: true` can't express. Enforced here so a malformed booking
 * can never reach the database from any code path.
 */
bookingSchema.pre("validate", function requireKindTarget(next) {
  if (this.kind === "hotel") {
    if (!this.hotel) return next(new Error("A hotel booking requires a hotel."));
    if (!this.stay?.checkIn || !this.stay?.checkOut) {
      return next(new Error("A hotel booking requires check-in and check-out dates."));
    }
    if (this.stay.checkOut <= this.stay.checkIn) {
      return next(new Error("Check-out must be after check-in."));
    }
    // Keep the canonical date aligned with the stay.
    this.travelDate = this.stay.checkIn;
  } else if (!this.package) {
    return next(new Error("A package booking requires a package."));
  }
  next();
});

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
