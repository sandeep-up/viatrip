import mongoose from "mongoose";

/**
 * In-app notification shown in the header bell.
 *
 * Written alongside (not instead of) transactional email: email can bounce,
 * land in spam, or be sent to an address the traveller no longer reads, so the
 * in-app copy is the durable record they can always come back to.
 */
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Dot-namespaced, mirrors the audit actions: "booking.confirmed",
    // "booking.cancelled", "refund.processed", "review.requested".
    type: { type: String, required: true, index: true },

    title: { type: String, required: true },
    body: { type: String, default: "" },

    // Client-side route this notification points at, e.g. "/dashboard".
    link: { type: String, default: "" },

    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },

    read: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// The bell's two queries: newest-first for this user, and the unread count.
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
