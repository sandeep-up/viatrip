import Booking from "../models/Booking.js";
import Refund from "../models/Refund.js";
import AuditLog from "../models/AuditLog.js";
import {
  notifyBookingConfirmed,
  notifyBookingCancelled,
  notifyRefundProcessed,
} from "./notificationService.js";

/**
 * What actually happens in response to each event.
 *
 * These live in their own file, separate from both the publisher and the
 * consumer, because BOTH need them:
 *
 *   - With Kafka running, the consumer process imports and calls them.
 *   - Without Kafka, eventBus calls them inline.
 *
 * One definition, two execution modes. If the handlers lived inside the
 * consumer, the inline fallback would need a duplicate copy — and the copies
 * would drift.
 *
 * EVERY HANDLER MUST BE IDEMPOTENT. Kafka guarantees at-least-once delivery,
 * so a handler can and will run twice for the same event (a consumer restart
 * before the offset was committed is enough). Re-sending one email is a minor
 * annoyance; re-issuing a refund is not, which is why the money movement stays
 * in the request path and only its *notification* is event-driven.
 *
 * Handlers take a small payload — ids, not documents. Serialising a whole
 * Mongoose document into a Kafka message would mean the consumer works from a
 * snapshot that may already be stale; re-reading by id gets current state.
 */

const handlers = {
  /** A payment was verified and the booking is confirmed. */
  "booking.confirmed": async ({ bookingId }) => {
    const booking = await Booking.findById(bookingId)
      .populate("package", "title slug")
      .populate("hotel", "name slug");

    if (!booking) return; // deleted between publish and consume

    await notifyBookingConfirmed(booking);
  },

  /** A customer cancelled. `refundId` is null when nothing was paid. */
  "booking.cancelled": async ({ bookingId, refundId }) => {
    const booking = await Booking.findById(bookingId)
      .populate("package", "title slug")
      .populate("hotel", "name slug");

    if (!booking) return;

    const refund = refundId ? await Refund.findById(refundId) : null;
    await notifyBookingCancelled(booking, refund);
  },

  /** Razorpay accepted a refund. */
  "refund.processed": async ({ bookingId, refundId }) => {
    const [booking, refund] = await Promise.all([
      Booking.findById(bookingId)
        .populate("package", "title slug")
        .populate("hotel", "name slug"),
      Refund.findById(refundId),
    ]);

    if (!booking || !refund) return;

    await notifyRefundProcessed(booking, refund);
  },

  /**
   * Analytics sink.
   *
   * Deliberately minimal — it exists to show the pattern: once events are on a
   * topic, adding a new consumer costs nothing and requires no change to the
   * code that publishes. A real deployment would send these to a warehouse.
   */
  "payment.verified": async ({ bookingId, amount }) => {
    await AuditLog.record({
      action: "analytics.payment",
      booking: bookingId,
      amount,
      actorRole: "system",
      message: "Payment observed by the analytics consumer",
    });
  },
};

/**
 * Run the handler for an event type.
 *
 * Unknown types are ignored rather than throwing: a newer producer may emit
 * events an older consumer has never heard of, and that should not crash the
 * worker.
 */
export async function handleEvent(type, payload) {
  const handler = handlers[type];
  if (!handler) return false;

  await handler(payload);
  return true;
}

export const knownEventTypes = Object.keys(handlers);
export default handlers;
