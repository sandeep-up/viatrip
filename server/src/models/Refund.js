import mongoose from "mongoose";

/**
 * Refund — one refund attempt against a paid booking.
 *
 * Lifecycle:
 *   pending   → created when a customer cancels a paid booking
 *   approved  → an admin cleared it for payout (skipped when auto-approve is on)
 *   processed → Razorpay accepted the refund and returned a refund id
 *   failed    → Razorpay rejected it; `failureReason` explains why
 *   rejected  → an admin declined the refund
 *
 * The money math is snapshotted at creation time so a later change to the
 * package's cancellation policy never rewrites history.
 */
const refundSchema = new mongoose.Schema(
  {
    // Indexed via the unique compound declaration below — no `index: true` here,
    // which would create a redundant second index on the same field.
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // --- Money (₹), snapshotted ---
    amountPaid: { type: Number, required: true, min: 0 },
    deduction: { type: Number, required: true, min: 0 },
    amountRefundable: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },

    // Human-readable explanation of which slab applied, shown to the customer.
    policyLabel: { type: String, default: "" },
    daysBeforeDeparture: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["pending", "approved", "processed", "failed", "rejected"],
      default: "pending",
      index: true,
    },

    reason: { type: String, default: "" }, // customer's cancellation reason

    // --- Provider ---
    provider: { type: String, default: "razorpay" },
    paymentId: { type: String, default: "" },   // the original payment being refunded
    providerRefundId: { type: String, default: "", index: true },
    failureReason: { type: String, default: "" },

    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    processedAt: { type: Date },
  },
  { timestamps: true }
);

// One refund per booking — the guard against double-refunding.
refundSchema.index({ booking: 1 }, { unique: true });

const Refund = mongoose.model("Refund", refundSchema);
export default Refund;
