import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import User from "../models/User.js";
import SiteContent from "../models/SiteContent.js";

import {
  createOrder,
  verifySignature,
  publicKey,
} from "../services/razorpayService.js";

/**
 * Create a booking + Razorpay order in one call. The booking is saved with
 * `status: pending_payment` — the client then opens Razorpay checkout and
 * calls `POST /bookings/verify` on success.
 */
export const createBooking = asyncHandler(async (req, res) => {
  const { packageId, travelDate, passengers, contact, notes } = req.body;

  const pkg = await Package.findById(packageId);
  if (!pkg || !pkg.isActive) throw ApiError.notFound("Package not available");
  if (pkg.priceOnRequest) {
    throw ApiError.badRequest("This is a custom package — please request a quote via Contact.");
  }

  // Tax rate + verification gates are admin-configurable via Site Content.
  const site = await SiteContent.getSingleton();

  if (site.booking?.requireEmailVerification !== false && !req.user.emailVerified) {
    throw ApiError.forbidden("Please verify your email before booking.");
  }
  if (site.booking?.requirePhoneVerification && !req.user.phoneVerified) {
    throw ApiError.forbidden("Please verify your phone number before booking.");
  }

  const taxPercent = site.booking?.taxPercent ?? 5;

  const subtotal = pkg.price * passengers.length;
  const taxes = Math.round(subtotal * (taxPercent / 100));
  const total = subtotal + taxes;

  const booking = await Booking.create({
    user: req.user._id,
    package: pkg._id,
    travelDate,
    passengers,
    contact,
    notes,
    priceSnapshot: {
      pricePerPerson: pkg.price,
      passengers: passengers.length,
      subtotal,
      taxes,
      total,
      currency: pkg.currency || "INR",
    },
  });

  const order = await createOrder({
    amountInPaise: total * 100,
    currency: booking.priceSnapshot.currency,
    receipt: booking.reference,
    notes: {
      bookingId: booking._id.toString(),
      packageSlug: pkg.slug,
    },
  });

  booking.payment.orderId = order.id;
  await booking.save();

  res.status(201).json(
    ok({
      booking,
      razorpay: {
        keyId: publicKey(),
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      },
    }, "Booking initiated")
  );
});

/**
 * Verify Razorpay signature and confirm the booking.
 * If verification fails the booking is left as pending_payment so the user
 * can retry — we do NOT mark it failed on a single signature mismatch.
 */
export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    bookingId,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound("Booking not found");
  if (booking.user.toString() !== req.user._id.toString()) {
    throw ApiError.forbidden();
  }
  if (booking.payment.orderId !== orderId) {
    throw ApiError.badRequest("Order does not match this booking");
  }

  const authentic = verifySignature({ orderId, paymentId, signature });
  if (!authentic) throw ApiError.badRequest("Invalid payment signature");

  booking.status = "confirmed";
  booking.payment.paymentId = paymentId;
  booking.payment.signature = signature;
  booking.payment.status = "paid";
  booking.payment.paidAt = new Date();
  await booking.save();

  await Package.updateOne({ _id: booking.package }, { $inc: { bookingCount: 1 } });

  res.json(ok(booking, "Payment verified — booking confirmed"));
});

// Customer sees their guide's identity only within this window before pickup.
const GUIDE_REVEAL_HOURS = 6;

/**
 * Shape a booking for the CUSTOMER: the guide is temporary and can change, so
 * we hide the guide's identity until ~6h before pickup, then reveal name/phone.
 * Before that we only say a guide is arranged.
 */
function shapeForCustomer(b) {
  const hasGuide = Boolean(b.guide);
  const msUntil = new Date(b.travelDate).getTime() - Date.now();
  const withinReveal = msUntil <= GUIDE_REVEAL_HOURS * 3600_000;

  const guideInfo = {
    arranged: hasGuide,
    revealed: hasGuide && withinReveal,
    note: "Your guide is temporary and may change until the journey begins. Their details appear about 6 hours before pickup.",
    ...(hasGuide && withinReveal && b.guide?.name
      ? { name: b.guide.name, phone: b.guide.phone }
      : {}),
  };
  const { guide, ...rest } = b;
  return { ...rest, guideInfo };
}

export const listMyBookings = asyncHandler(async (req, res) => {
  const items = await Booking.find({ user: req.user._id })
    .populate("package", "slug title heroImageUrl duration")
    .populate("guide", "name phone")
    .sort({ createdAt: -1 })
    .lean();
  res.json(ok(items.map(shapeForCustomer)));
});

export const getMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
    .populate("package")
    .populate("guide", "name phone")
    .lean();
  if (!booking) throw ApiError.notFound();
  res.json(ok(shapeForCustomer(booking)));
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (!booking) throw ApiError.notFound();
  if (["cancelled", "completed"].includes(booking.status)) {
    throw ApiError.badRequest(`Booking is already ${booking.status}`);
  }
  booking.status = "cancelled";
  await booking.save();
  // Refund flow left to admin (Razorpay refunds API) — out of scope here.
  res.json(ok(booking, "Booking cancelled"));
});

// --- Admin ---
export const listAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const items = await Booking.find(filter)
    .populate("user", "name email phone")
    .populate("package", "slug title")
    .populate("guide", "name email phone")
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  res.json(ok(items));
});

/**
 * Admin: change a booking's status. This is how a booking reaches
 * `completed` (which unlocks the customer's ability to review) or
 * `refunded` after an out-of-band Razorpay refund.
 */
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ["pending_payment", "confirmed", "completed", "cancelled", "refunded"];
  if (!allowed.includes(status)) throw ApiError.badRequest("Invalid status");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound();

  booking.status = status;
  if (status === "refunded") booking.payment.status = "refunded";
  await booking.save();

  res.json(ok(booking, `Booking marked ${status}`));
});

/**
 * Admin/manager: assign (or clear) the tour guide for a booking.
 * Pass guideId=null to unassign.
 */
export const assignGuide = asyncHandler(async (req, res) => {
  const { guideId } = req.body;

  if (guideId) {
    const guide = await User.findOne({ _id: guideId, role: "guide", status: "active" }).lean();
    if (!guide) throw ApiError.badRequest("Not an active guide");
  }

  const booking = await Booking.findByIdAndUpdate(
    req.params.id,
    { guide: guideId || null },
    { new: true }
  ).populate("guide", "name email phone");
  if (!booking) throw ApiError.notFound();

  res.json(ok(booking, guideId ? "Guide assigned" : "Guide unassigned"));
});
