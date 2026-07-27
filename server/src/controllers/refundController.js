import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import Refund from "../models/Refund.js";
import AuditLog from "../models/AuditLog.js";
import { processRefund } from "../services/refundProcessor.js";

/** Customer: refunds on their own bookings. */
export const listMine = asyncHandler(async (req, res) => {
  const items = await Refund.find({ user: req.user._id })
    .populate("booking", "reference travelDate")
    .sort({ createdAt: -1 })
    .lean();
  res.json(ok(items));
});

// --- Admin (business) ---
export const listAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const items = await Refund.find(filter)
    .populate("user", "name email phone")
    .populate("booking", "reference travelDate status")
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  res.json(ok(items));
});

/**
 * Approve a pending refund and immediately send it to Razorpay.
 * Used when auto-approval is switched off.
 */
export const approve = asyncHandler(async (req, res) => {
  const refund = await Refund.findById(req.params.id);
  if (!refund) throw ApiError.notFound("Refund not found");
  if (["processed", "rejected"].includes(refund.status)) {
    throw ApiError.badRequest(`This refund is already ${refund.status}.`);
  }

  try {
    const updated = await processRefund(refund._id, req.user);
    res.json(ok(updated, "Refund approved and sent to Razorpay"));
  } catch (err) {
    // The refund row is already marked `failed` with a reason by the processor.
    throw ApiError.badRequest(
      err?.error?.description || err.message || "Razorpay rejected this refund."
    );
  }
});

/** Retry a previously failed refund. */
export const retry = asyncHandler(async (req, res) => {
  const refund = await Refund.findById(req.params.id);
  if (!refund) throw ApiError.notFound("Refund not found");
  if (refund.status !== "failed") {
    throw ApiError.badRequest("Only a failed refund can be retried.");
  }

  refund.status = "approved";
  refund.failureReason = "";
  await refund.save();

  try {
    const updated = await processRefund(refund._id, req.user);
    res.json(ok(updated, "Refund retried"));
  } catch (err) {
    throw ApiError.badRequest(
      err?.error?.description || err.message || "Razorpay rejected this refund."
    );
  }
});

export const reject = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const refund = await Refund.findById(req.params.id);
  if (!refund) throw ApiError.notFound("Refund not found");
  if (refund.status === "processed") {
    throw ApiError.badRequest("This refund has already been paid out.");
  }

  refund.status = "rejected";
  refund.reviewedBy = req.user._id;
  refund.reviewedAt = new Date();
  refund.failureReason = reason || "Rejected by admin";
  await refund.save();

  await AuditLog.record({
    action: "refund.rejected",
    actor: req.user._id,
    actorRole: req.user.role,
    booking: refund.booking,
    refund: refund._id,
    amount: refund.amountRefundable,
    message: refund.failureReason,
    ip: req.ip,
  });

  res.json(ok(refund, "Refund rejected"));
});

/** Admin: the audit trail, optionally scoped to one booking. */
export const listAuditLogs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.booking) filter.booking = req.query.booking;
  if (req.query.action) filter.action = req.query.action;

  const items = await AuditLog.find(filter)
    .populate("actor", "name email role")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  res.json(ok(items));
});
