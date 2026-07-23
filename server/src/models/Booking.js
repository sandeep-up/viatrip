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

const bookingSchema = new mongoose.Schema(
  {
    // Human-readable reference shown to the user in emails & invoices.
    reference: { type: String, unique: true, index: true },

    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    package: { type: mongoose.Schema.Types.ObjectId, ref: "Package", required: true, index: true },

    // Tour guide assigned to attend this booking (admin/manager assigns).
    guide: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, default: null },

    travelDate: { type: Date, required: true },
    passengers: { type: [passengerSchema], validate: (v) => v.length >= 1 },

    contact: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
      phone: { type: String, required: true },
    },

    // Snapshotted at booking time so past invoices stay stable when the
    // package price changes later.
    priceSnapshot: {
      pricePerPerson: { type: Number, required: true, min: 0 },
      passengers: { type: Number, required: true, min: 1 },
      subtotal: { type: Number, required: true, min: 0 },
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
