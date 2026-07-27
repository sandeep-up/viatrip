import mongoose from "mongoose";

/**
 * AuditLog — an append-only trail of money-and-trust events: payments,
 * refunds, webhook deliveries and staff actions on them.
 *
 * Written by services, never edited or deleted through the API. Also serves as
 * the webhook idempotency store: a unique sparse index on `eventId` makes a
 * duplicate Razorpay delivery fail fast instead of double-processing.
 */
const auditLogSchema = new mongoose.Schema(
  {
    // Dot-namespaced, e.g. "payment.captured", "refund.created",
    // "refund.processed", "booking.cancelled", "webhook.received".
    action: { type: String, required: true, index: true },

    // Who caused it: a staff/customer user, or null for provider webhooks.
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    actorRole: { type: String, default: "system" },

    // What it was about (booking / refund / payment).
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null, index: true },
    refund: { type: mongoose.Schema.Types.ObjectId, ref: "Refund", default: null },

    // Provider event id — unique when present, so a replayed webhook is rejected.
    eventId: { type: String, default: null, index: true, unique: true, sparse: true },

    amount: { type: Number, default: null },
    message: { type: String, default: "" },

    // Free-form provider payload / diff. Kept small on purpose.
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },

    ip: { type: String, default: "" },
  },
  { timestamps: true }
);

/**
 * Record an event. Never throws — an audit failure must not break the business
 * operation that triggered it (the caller's work is already done).
 * Returns the created doc, or null if it was a duplicate/error.
 */
auditLogSchema.statics.record = async function record(entry) {
  try {
    return await this.create(entry);
  } catch (err) {
    // 11000 = duplicate eventId, i.e. a webhook we've already handled.
    if (err.code !== 11000) console.error("[audit] write failed:", err.message);
    return null;
  }
};

const AuditLog = mongoose.model("AuditLog", auditLogSchema);
export default AuditLog;
