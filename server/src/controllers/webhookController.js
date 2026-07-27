import Booking from "../models/Booking.js";
import Refund from "../models/Refund.js";
import Coupon from "../models/Coupon.js";
import Package from "../models/Package.js";
import AuditLog from "../models/AuditLog.js";
import { verifyWebhookSignature, isWebhookConfigured } from "../services/razorpayService.js";

/**
 * Razorpay webhook receiver.
 *
 * This is the safety net behind client-side verification: if the browser dies
 * between payment and `POST /bookings/verify`, the webhook still confirms the
 * booking. It must therefore be idempotent — the same event can arrive twice,
 * and can race the client's own verify call.
 *
 * Mounted with a RAW body parser (see app.js) because the signature is computed
 * over the exact bytes Razorpay sent.
 *
 * Deliberately NOT wrapped in asyncHandler: webhook errors must not surface as
 * the app's JSON error envelope, and we answer 2xx on anything we've durably
 * recorded so Razorpay stops retrying.
 */
export async function razorpayWebhook(req, res) {
  // Fail closed: without a configured secret we cannot trust anything.
  if (!isWebhookConfigured()) {
    console.error("[webhook] RAZORPAY_WEBHOOK_SECRET is not set — rejecting delivery");
    return res.status(503).json({ success: false, message: "Webhook not configured" });
  }

  const signature = req.headers["x-razorpay-signature"];
  if (!verifyWebhookSignature(req.body, signature)) {
    console.warn("[webhook] invalid signature — rejected");
    return res.status(400).json({ success: false, message: "Invalid signature" });
  }

  let payload;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.status(400).json({ success: false, message: "Malformed payload" });
  }

  const event = payload.event;
  // Razorpay sends a unique delivery id per event; fall back to a composite key.
  const eventId =
    req.headers["x-razorpay-event-id"] ||
    `${event}:${payload.payload?.payment?.entity?.id || payload.payload?.refund?.entity?.id || Date.now()}`;

  // Idempotency: the unique index on eventId rejects a replay, and `record`
  // returns null in that case.
  const logged = await AuditLog.record({
    action: "webhook.received",
    actorRole: "razorpay",
    eventId,
    message: event,
    meta: { event },
  });
  if (!logged) {
    return res.json({ success: true, message: "Duplicate event ignored" });
  }

  try {
    switch (event) {
      case "payment.captured":
        await handlePaymentCaptured(payload);
        break;
      case "payment.failed":
        await handlePaymentFailed(payload);
        break;
      case "refund.processed":
      case "refund.failed":
        await handleRefundUpdate(event, payload);
        break;
      default:
        // Unhandled events are still acknowledged — they're logged above.
        break;
    }
  } catch (err) {
    // We've already recorded receipt; log and 200 so Razorpay doesn't hammer us
    // with retries for a bug on our side. The audit row is the paper trail.
    console.error(`[webhook] handler error for ${event}:`, err.message);
  }

  res.json({ success: true });
}

/**
 * Confirm a booking straight from the provider. Mirrors the logic in
 * bookingController.verifyPayment, and is a no-op if the client already ran it.
 */
async function handlePaymentCaptured(payload) {
  const entity = payload.payload?.payment?.entity;
  if (!entity) return;

  const bookingId = entity.notes?.bookingId;
  const booking = bookingId
    ? await Booking.findById(bookingId)
    : await Booking.findOne({ "payment.orderId": entity.order_id });

  if (!booking) return;
  // Already confirmed by the client's verify call — nothing to do.
  if (booking.status === "confirmed" && booking.payment.status === "paid") return;

  booking.status = "confirmed";
  booking.payment.paymentId = entity.id;
  booking.payment.status = "paid";
  booking.payment.paidAt = new Date();
  await booking.save();

  await Package.updateOne({ _id: booking.package }, { $inc: { bookingCount: 1 } });
  if (booking.coupon?.couponId) {
    await Coupon.updateOne({ _id: booking.coupon.couponId }, { $inc: { usedCount: 1 } });
  }

  await AuditLog.record({
    action: "payment.captured",
    actorRole: "razorpay",
    booking: booking._id,
    amount: (entity.amount || 0) / 100,
    message: `Booking ${booking.reference} confirmed via webhook`,
    meta: { paymentId: entity.id, orderId: entity.order_id },
  });
}

/** Record a failed payment. The booking stays pending so the user can retry. */
async function handlePaymentFailed(payload) {
  const entity = payload.payload?.payment?.entity;
  if (!entity) return;

  const bookingId = entity.notes?.bookingId;
  const booking = bookingId
    ? await Booking.findById(bookingId)
    : await Booking.findOne({ "payment.orderId": entity.order_id });
  if (!booking) return;

  await AuditLog.record({
    action: "payment.failed",
    actorRole: "razorpay",
    booking: booking._id,
    amount: (entity.amount || 0) / 100,
    message: entity.error_description || "Payment failed",
    meta: { paymentId: entity.id, code: entity.error_code },
  });
}

/** Reconcile a refund's final state as reported by Razorpay. */
async function handleRefundUpdate(event, payload) {
  const entity = payload.payload?.refund?.entity;
  if (!entity) return;

  const refund =
    (await Refund.findOne({ providerRefundId: entity.id })) ||
    (entity.notes?.refundId ? await Refund.findById(entity.notes.refundId) : null);
  if (!refund) return;

  if (event === "refund.processed") {
    refund.status = "processed";
    refund.processedAt = new Date();
    refund.providerRefundId = entity.id;
    await refund.save();
    await Booking.updateOne(
      { _id: refund.booking },
      { $set: { status: "refunded", "payment.status": "refunded" } }
    );
  } else {
    refund.status = "failed";
    refund.failureReason = entity.error_description || "Refund failed at Razorpay";
    await refund.save();
  }

  await AuditLog.record({
    action: `refund.${event === "refund.processed" ? "confirmed" : "failed"}`,
    actorRole: "razorpay",
    booking: refund.booking,
    refund: refund._id,
    amount: refund.amountRefundable,
    message: `Razorpay reported ${event}`,
    meta: { providerRefundId: entity.id },
  });
}
