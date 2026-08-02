/**
 * Refund payout — the single place that actually moves money back to a
 * customer. Both the auto-approve path (customer cancels) and the manual path
 * (admin approves) funnel through `processRefund`, so the duplicate guard and
 * audit trail can't be bypassed by taking a different route.
 */
import Refund from "../models/Refund.js";
import Booking from "../models/Booking.js";
import AuditLog from "../models/AuditLog.js";
import { createRefund } from "./razorpayService.js";
import { publish } from "./eventBus.js";

/**
 * Send an approved refund to Razorpay and record the outcome.
 *
 * Concurrency: the status transition is claimed with a conditional update, so
 * two admins clicking "process" at the same moment can only produce one payout.
 *
 * @param {string} refundId
 * @param {Object} actor — { _id, role } of the staff member, or null for system
 * @param {Object} opts
 * @param {boolean} opts.notify — email the customer that the refund was sent.
 *   The customer cancellation flow passes `false`, because it already sends one
 *   combined "cancelled + refund" email; without this the traveller would get
 *   two emails about the same event.
 * @returns {Promise<Refund>} the updated refund
 */
export async function processRefund(refundId, actor = null, { notify = true } = {}) {
  // Claim it: only a pending/approved refund can move to processing.
  const claimed = await Refund.findOneAndUpdate(
    { _id: refundId, status: { $in: ["pending", "approved"] } },
    { $set: { status: "approved", reviewedBy: actor?._id || null, reviewedAt: new Date() } },
    { new: true }
  );
  if (!claimed) {
    // Either already processed, or rejected — return current state unchanged.
    return Refund.findById(refundId);
  }

  // Nothing to pay out (100% deduction) — close it out without calling Razorpay.
  if (claimed.amountRefundable <= 0) {
    claimed.status = "processed";
    claimed.processedAt = new Date();
    await claimed.save();
    await Booking.updateOne({ _id: claimed.booking }, { $set: { status: "cancelled" } });
    await AuditLog.record({
      action: "refund.processed",
      actor: actor?._id || null,
      actorRole: actor?.role || "system",
      booking: claimed.booking,
      refund: claimed._id,
      amount: 0,
      message: "No refundable amount under the cancellation policy",
    });
    return claimed;
  }

  try {
    const rzpRefund = await createRefund({
      paymentId: claimed.paymentId,
      amountInPaise: Math.round(claimed.amountRefundable * 100),
      notes: { refundId: claimed._id.toString(), bookingId: claimed.booking.toString() },
    });

    claimed.status = "processed";
    claimed.providerRefundId = rzpRefund?.id || "";
    claimed.processedAt = new Date();
    await claimed.save();

    await Booking.updateOne(
      { _id: claimed.booking },
      { $set: { status: "refunded", "payment.status": "refunded" } }
    );

    await AuditLog.record({
      action: "refund.processed",
      actor: actor?._id || null,
      actorRole: actor?.role || "system",
      booking: claimed.booking,
      refund: claimed._id,
      amount: claimed.amountRefundable,
      message: `Refund sent to Razorpay (${rzpRefund?.id || "no id"})`,
      meta: { providerRefundId: rzpRefund?.id, speed: rzpRefund?.speed_processed },
    });

    if (notify) {
      // Published rather than sent directly, so an admin approving a batch of
      // refunds isn't held up by the email provider on each one.
      await publish("refund.processed", {
        bookingId: claimed.booking.toString(),
        refundId: claimed._id.toString(),
      });
    }

    return claimed;
  } catch (err) {
    claimed.status = "failed";
    claimed.failureReason = err?.error?.description || err.message || "Refund failed";
    await claimed.save();

    await AuditLog.record({
      action: "refund.failed",
      actor: actor?._id || null,
      actorRole: actor?.role || "system",
      booking: claimed.booking,
      refund: claimed._id,
      amount: claimed.amountRefundable,
      message: claimed.failureReason,
    });

    // Surfaced to the caller so an admin sees why; the customer-facing cancel
    // path swallows this (the cancellation itself already succeeded).
    throw err;
  }
}
