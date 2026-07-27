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
    package: { type: mongoose.Schema.Types.ObjectId, ref: "Package", required: true, index: true },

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

    travelDate: { type: Date, required: true },
    passengers: { type: [passengerSchema], validate: (v) => v.length >= 1 },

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
      pricePerPerson: { type: Number, required: true, min: 0 },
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

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
