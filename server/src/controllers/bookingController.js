import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import Hotel from "../models/Hotel.js";
import User from "../models/User.js";
import Slot from "../models/Slot.js";
import PickupPoint from "../models/PickupPoint.js";
import Coupon from "../models/Coupon.js";
import Refund from "../models/Refund.js";
import AuditLog from "../models/AuditLog.js";
import SiteContent from "../models/SiteContent.js";

import {
  createOrder,
  verifySignature,
  publicKey,
} from "../services/razorpayService.js";
import { buildVoucher } from "../services/voucherService.js";
import { quoteRefund } from "../services/refundService.js";
import { processRefund } from "../services/refundProcessor.js";
import {
  reserveRooms,
  releaseBookingRooms,
  nightCount,
} from "../services/roomAvailabilityService.js";
// Notifications are no longer called directly — they are triggered by events
// published to the bus, which dispatches them to a Kafka consumer when one is
// available and runs them inline when it is not.
import { publish, publishAsync } from "../services/eventBus.js";

/**
 * Atomically reserve `seats` on a departure. The conditional update guarantees
 * two concurrent checkouts can never oversell the last seat — Mongo evaluates
 * the availability predicate and the $inc as a single document operation.
 * Returns the updated slot, or null if it just sold out / went away.
 */
async function reserveSeats(slotId, packageId, seats) {
  return Slot.findOneAndUpdate(
    {
      _id: slotId,
      package: packageId,
      status: "open",
      date: { $gte: new Date() },
      $expr: { $gte: [{ $subtract: ["$capacity", "$seatsBooked"] }, seats] },
    },
    { $inc: { seatsBooked: seats } },
    { new: true }
  );
}

/**
 * Return whatever capacity a booking is holding — tour seats or hotel rooms.
 * Both underlying releases are guarded against running twice.
 */
async function releaseCapacity(booking) {
  if (booking.kind === "hotel") {
    await releaseBookingRooms(booking);
    return;
  }
  if (booking.slot && booking.seatsReserved && booking.seats > 0) {
    await Slot.updateOne({ _id: booking.slot }, { $inc: { seatsBooked: -booking.seats } });
    booking.seatsReserved = false;
  }
}

/**
 * The policy source for a booking: the hotel for a stay, the package for a
 * tour. Either may define its own slabs; the refund engine falls back to the
 * site-wide default when they don't.
 */
async function policySourceFor(booking) {
  return booking.kind === "hotel"
    ? Hotel.findById(booking.hotel).select("cancellationRules cancellationPolicy").lean()
    : booking.package;
}

/**
 * Create a booking + Razorpay order in one call. The booking is saved with
 * `status: pending_payment` — the client then opens Razorpay checkout and
 * calls `POST /bookings/verify` on success.
 *
 * Seats are reserved on the chosen departure BEFORE the order is created, so an
 * overbooking is impossible. If anything downstream fails, the seats are
 * released again.
 */
export const createBooking = asyncHandler(async (req, res) => {
  const {
    packageId,
    slotId,
    travelDate,
    passengers,
    contact,
    emergencyContact,
    pickupPointId,
    roomPreference,
    mealPreference,
    couponCode,
    notes,
  } = req.body;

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

  const seats = passengers.length;

  // --- Resolve departure + effective travel date + per-person price ---------
  let slotDoc = null;
  let effectiveDate = travelDate;
  let pricePerPerson = pkg.price;

  if (slotId) {
    // Look up first (for price/pickup validation) then reserve atomically.
    const slot = await Slot.findOne({ _id: slotId, package: pkg._id });
    if (!slot || slot.status !== "open") throw ApiError.notFound("That departure isn't available.");
    if (slot.priceOverride != null) pricePerPerson = slot.priceOverride;
    effectiveDate = slot.date;

    // If the departure restricts pickup points, enforce membership.
    if (pickupPointId && slot.pickupPoints?.length) {
      const allowed = slot.pickupPoints.some((id) => id.toString() === pickupPointId);
      if (!allowed) throw ApiError.badRequest("Selected pickup point isn't offered on this departure.");
    }
  }

  // --- Validate pickup + preferences ---------------------------------------
  let pickupPoint = null;
  if (pickupPointId) {
    pickupPoint = await PickupPoint.findOne({ _id: pickupPointId, isActive: true }).lean();
    if (!pickupPoint) throw ApiError.badRequest("Selected pickup point isn't available.");
  }
  if (roomPreference && pkg.roomOptions?.length && !pkg.roomOptions.includes(roomPreference)) {
    throw ApiError.badRequest("Invalid room preference.");
  }
  if (mealPreference && pkg.mealOptions?.length && !pkg.mealOptions.includes(mealPreference)) {
    throw ApiError.badRequest("Invalid meal preference.");
  }

  // --- Pricing (coupon applied on the subtotal, tax on the discounted base) -
  const subtotal = pricePerPerson * seats;

  let discount = 0;
  let couponSnapshot = { code: null, couponId: null };
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    if (!coupon) throw ApiError.badRequest("That coupon code isn't valid.");
    const userUsage = await Booking.countDocuments({
      user: req.user._id,
      "coupon.couponId": coupon._id,
      status: { $ne: "cancelled" },
    });
    const result = coupon.evaluate({ subtotal, packageId: pkg._id, userUsage });
    if (!result.ok) throw ApiError.badRequest(result.message);
    discount = result.discount;
    couponSnapshot = { code: coupon.code, couponId: coupon._id };
  }

  const taxPercent = site.booking?.taxPercent ?? 5;
  const taxes = Math.round((subtotal - discount) * (taxPercent / 100));
  const total = subtotal - discount + taxes;

  // --- Reserve seats (only for slot-based bookings) -------------------------
  if (slotId) {
    slotDoc = await reserveSeats(slotId, pkg._id, seats);
    if (!slotDoc) {
      throw ApiError.conflict(
        "Sorry — that departure just sold out or doesn't have enough seats left."
      );
    }
  }

  // From here on, any failure must release the seats we just reserved.
  try {
    const booking = await Booking.create({
      user: req.user._id,
      package: pkg._id,
      slot: slotId || null,
      seats,
      seatsReserved: Boolean(slotId),
      travelDate: effectiveDate,
      passengers,
      pickupPoint: pickupPoint?._id || null,
      roomPreference: roomPreference || "",
      mealPreference: mealPreference || "",
      contact,
      emergencyContact: emergencyContact || {},
      coupon: couponSnapshot,
      notes,
      priceSnapshot: {
        pricePerPerson,
        passengers: seats,
        subtotal,
        discount,
        taxes,
        total,
        currency: pkg.currency || "INR",
      },
    });

    const order = await createOrder({
      amountInPaise: total * 100,
      currency: booking.priceSnapshot.currency,
      receipt: booking.reference,
      notes: { bookingId: booking._id.toString(), packageSlug: pkg.slug },
    });

    booking.payment.orderId = order.id;
    await booking.save();

    res.status(201).json(
      ok(
        {
          booking,
          razorpay: {
            keyId: publicKey(),
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
          },
        },
        "Booking initiated"
      )
    );
  } catch (err) {
    // Roll the seats back so a payment-gateway hiccup doesn't strand capacity.
    if (slotDoc) {
      await Slot.updateOne({ _id: slotId }, { $inc: { seatsBooked: -seats } });
    }
    throw err;
  }
});

/**
 * Create a HOTEL booking + Razorpay order.
 *
 * Mirrors createBooking: rooms are held for every night of the stay before the
 * order exists, and released again if anything downstream fails. Verification,
 * cancellation and refunds are shared with tour bookings — this endpoint only
 * covers what's genuinely different about a stay.
 */
export const createHotelBooking = asyncHandler(async (req, res) => {
  const {
    hotelId, roomCode, checkIn, checkOut,
    rooms = 1, guests = 1,
    contact, emergencyContact, couponCode, notes,
  } = req.body;

  const hotel = await Hotel.findById(hotelId);
  if (!hotel || !hotel.isActive) throw ApiError.notFound("Hotel not available");

  const room = (hotel.roomTypes || []).find((r) => r.code === roomCode && r.isActive !== false);
  if (!room) throw ApiError.badRequest("That room type isn't available.");

  const site = await SiteContent.getSingleton();
  if (site.booking?.requireEmailVerification !== false && !req.user.emailVerified) {
    throw ApiError.forbidden("Please verify your email before booking.");
  }
  if (site.booking?.requirePhoneVerification && !req.user.phoneVerified) {
    throw ApiError.forbidden("Please verify your phone number before booking.");
  }

  // --- Validate the stay ----------------------------------------------------
  const nights = nightCount(checkIn, checkOut);
  if (nights < 1) throw ApiError.badRequest("Check-out must be after check-in.");

  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (new Date(checkIn) < today) throw ApiError.badRequest("Check-in cannot be in the past.");

  const roomCount = Math.max(1, Number(rooms));
  const guestCount = Math.max(1, Number(guests));
  if (guestCount > room.maxOccupancy * roomCount) {
    throw ApiError.badRequest(
      `${room.name} sleeps ${room.maxOccupancy} per room — please add more rooms.`
    );
  }

  // --- Pricing (room-nights; coupon on subtotal, tax on the discounted base) -
  const roomNights = nights * roomCount;
  const subtotal = room.pricePerNight * roomNights;

  let discount = 0;
  let couponSnapshot = { code: null, couponId: null };
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    if (!coupon) throw ApiError.badRequest("That coupon code isn't valid.");
    const userUsage = await Booking.countDocuments({
      user: req.user._id,
      "coupon.couponId": coupon._id,
      status: { $ne: "cancelled" },
    });
    const result = coupon.evaluate({ subtotal, userUsage });
    if (!result.ok) throw ApiError.badRequest(result.message);
    discount = result.discount;
    couponSnapshot = { code: coupon.code, couponId: coupon._id };
  }

  const taxPercent = site.booking?.taxPercent ?? 5;
  const taxes = Math.round((subtotal - discount) * (taxPercent / 100));
  const total = subtotal - discount + taxes;

  // --- Hold the rooms, then build the order ---------------------------------
  await reserveRooms({
    hotelId: hotel._id,
    roomCode: room.code,
    totalRooms: room.totalRooms,
    checkIn, checkOut,
    rooms: roomCount,
  });

  let booking = null;
  try {
    booking = await Booking.create({
      user: req.user._id,
      kind: "hotel",
      hotel: hotel._id,
      stay: {
        roomCode: room.code,
        roomName: room.name,
        checkIn, checkOut,
        nights,
        rooms: roomCount,
        guests: guestCount,
        roomsReserved: true,
      },
      travelDate: checkIn, // canonical date — keeps the refund engine uniform
      passengers: [],
      contact,
      emergencyContact: emergencyContact || {},
      coupon: couponSnapshot,
      notes,
      priceSnapshot: {
        pricePerPerson: room.pricePerNight, // nightly rate
        passengers: roomNights,             // room-nights
        subtotal, discount, taxes, total,
        currency: "INR",
      },
    });

    const order = await createOrder({
      amountInPaise: total * 100,
      currency: booking.priceSnapshot.currency,
      receipt: booking.reference,
      notes: { bookingId: booking._id.toString(), hotelSlug: hotel.slug },
    });

    booking.payment.orderId = order.id;
    await booking.save();

    res.status(201).json(
      ok(
        {
          booking,
          razorpay: {
            keyId: publicKey(),
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
          },
        },
        "Booking initiated"
      )
    );
  } catch (err) {
    // Hand the rooms back so a gateway hiccup doesn't strand inventory.
    await releaseBookingRooms(
      booking || {
        kind: "hotel",
        hotel: hotel._id,
        stay: { roomCode: room.code, checkIn, checkOut, rooms: roomCount, roomsReserved: true },
      }
    );
    if (booking) await booking.save().catch(() => {});
    throw err;
  }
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
  // Idempotency: a duplicate verify (double-click, retry) must not re-run
  // side effects like coupon redemption or booking-count increments.
  if (booking.status === "confirmed" && booking.payment.status === "paid") {
    return res.json(ok(booking, "Payment already verified"));
  }

  const authentic = verifySignature({ orderId, paymentId, signature });
  if (!authentic) throw ApiError.badRequest("Invalid payment signature");

  booking.status = "confirmed";
  booking.payment.paymentId = paymentId;
  booking.payment.signature = signature;
  booking.payment.status = "paid";
  booking.payment.paidAt = new Date();
  await booking.save();

  // Credit the thing that was actually booked.
  if (booking.kind === "hotel") {
    await Hotel.updateOne({ _id: booking.hotel }, { $inc: { bookingCount: 1 } });
  } else {
    await Package.updateOne({ _id: booking.package }, { $inc: { bookingCount: 1 } });
  }

  // Redeem the coupon now that money has actually changed hands.
  if (booking.coupon?.couponId) {
    await Coupon.updateOne({ _id: booking.coupon.couponId }, { $inc: { usedCount: 1 } });
  }

  await AuditLog.record({
    action: "payment.verified",
    actor: req.user._id,
    actorRole: req.user.role,
    booking: booking._id,
    amount: booking.priceSnapshot?.total ?? 0,
    message: `Payment ${paymentId} verified for ${booking.reference}`,
    meta: { orderId, paymentId },
    ip: req.ip,
  });

  /**
   * Hand the side effects to the event bus instead of doing them here.
   *
   * With Kafka running, this returns as soon as the event is queued and a
   * separate consumer sends the confirmation email — so the customer's
   * checkout no longer waits on the email provider. Without Kafka, the same
   * handler runs inline and behaviour is unchanged.
   *
   * Only the id is published, not the document: the consumer re-reads current
   * state rather than working from a snapshot that may already be stale.
   */
  await publish("booking.confirmed", { bookingId: booking._id.toString() });

  publishAsync("payment.verified", {
    bookingId: booking._id.toString(),
    amount: booking.priceSnapshot?.total ?? 0,
  });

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
    .populate("hotel", "slug name city heroImageUrl")
    .populate("guide", "name phone")
    .populate("pickupPoint", "name city reportingTime")
    .sort({ createdAt: -1 })
    .lean();
  res.json(ok(items.map(shapeForCustomer)));
});

export const getMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
    .populate("package")
    .populate("hotel", "slug name city address heroImageUrl checkInTime checkOutTime")
    .populate("guide", "name phone")
    .populate("pickupPoint", "name city address reportingTime mapUrl")
    .lean();
  if (!booking) throw ApiError.notFound();
  res.json(ok(shapeForCustomer(booking)));
});

/**
 * Printable travel voucher (with QR) for a confirmed booking. Only the owner
 * can fetch it, and only once payment has been confirmed.
 */
export const getMyVoucher = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
    .populate("package", "title slug duration")
    .populate("hotel", "name slug city address checkInTime checkOutTime")
    .populate("pickupPoint", "name city address reportingTime mapUrl");
  if (!booking) throw ApiError.notFound();
  if (!["confirmed", "completed"].includes(booking.status)) {
    throw ApiError.badRequest("Your voucher will be available once payment is confirmed.");
  }
  const voucher = await buildVoucher(booking);
  res.json(ok(voucher));
});

/**
 * Preview what cancelling would refund, WITHOUT cancelling. Lets the customer
 * see the deduction before committing — same engine the real cancel uses.
 */
export const getCancellationQuote = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id }).populate(
    "package",
    "cancellationRules cancellationPolicy title"
  );
  if (!booking) throw ApiError.notFound();
  if (["cancelled", "refunded", "completed"].includes(booking.status)) {
    throw ApiError.badRequest(`This booking is already ${booking.status}.`);
  }

  const paid = booking.payment?.status === "paid";
  const quote = await quoteRefund(booking, await policySourceFor(booking));

  res.json(
    ok({
      ...quote,
      // An unpaid booking has nothing to refund — say so plainly.
      refundable: paid,
      ...(paid ? {} : { amountRefundable: 0, deduction: 0, amountPaid: 0 }),
      policyText: booking.package?.cancellationPolicy || "",
    })
  );
});

/**
 * Cancel a booking. Seats are released immediately; if the booking was paid, a
 * Refund is created from the cancellation policy and — when auto-approve is on
 * — sent to Razorpay right away.
 */
export const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id }).populate(
    "package",
    "cancellationRules"
  );
  if (!booking) throw ApiError.notFound();
  if (["cancelled", "refunded", "completed"].includes(booking.status)) {
    throw ApiError.badRequest(`Booking is already ${booking.status}`);
  }

  const wasPaid = booking.payment?.status === "paid";
  const quote = wasPaid ? await quoteRefund(booking, await policySourceFor(booking)) : null;

  booking.status = "cancelled";
  await releaseCapacity(booking); // free the seats / rooms back to inventory
  await booking.save();

  await AuditLog.record({
    action: "booking.cancelled",
    actor: req.user._id,
    actorRole: req.user.role,
    booking: booking._id,
    amount: booking.priceSnapshot?.total ?? 0,
    message: req.body?.reason || "Cancelled by customer",
    ip: req.ip,
  });

  // Unpaid booking (abandoned checkout): nothing to refund.
  if (!wasPaid) {
    await publish("booking.cancelled", {
      bookingId: booking._id.toString(),
      refundId: null,
    });
    return res.json(ok({ booking, refund: null }, "Booking cancelled"));
  }

  // One refund per booking — a retry returns the existing one rather than
  // creating a second payout.
  let refund = await Refund.findOne({ booking: booking._id });
  if (!refund) {
    refund = await Refund.create({
      booking: booking._id,
      user: booking.user,
      amountPaid: quote.amountPaid,
      deduction: quote.deduction,
      amountRefundable: quote.amountRefundable,
      currency: quote.currency,
      policyLabel: quote.policyLabel,
      daysBeforeDeparture: quote.daysBeforeDeparture,
      reason: req.body?.reason || "",
      paymentId: booking.payment?.paymentId || "",
    });

    await AuditLog.record({
      action: "refund.created",
      actor: req.user._id,
      actorRole: req.user.role,
      booking: booking._id,
      refund: refund._id,
      amount: refund.amountRefundable,
      message: quote.policyLabel,
      ip: req.ip,
    });
  }

  // Auto-approve path: pay out immediately. A Razorpay failure must NOT undo
  // the cancellation — the refund is left `failed` for an admin to retry.
  const site = await SiteContent.getSingleton();
  if (site.booking?.autoApproveRefunds !== false) {
    try {
      // notify:false — the cancellation email below already reports the refund.
      refund = await processRefund(refund._id, { _id: req.user._id, role: "system" }, { notify: false });
    } catch {
      refund = await Refund.findById(refund._id);
    }
  }

  // processRefund may have moved the booking on to `refunded` — re-read so the
  // client isn't handed the stale `cancelled` snapshot from above.
  const fresh = await Booking.findById(booking._id).lean();

  // One cancellation notice covering the refund outcome. processRefund emits
  // its own "refund sent" event only on the admin-approval path, so an
  // auto-approved refund isn't announced twice.
  await publish("booking.cancelled", {
    bookingId: booking._id.toString(),
    refundId: refund?._id?.toString() || null,
  });

  res.json(
    ok(
      { booking: fresh, refund },
      refund.amountRefundable > 0
        ? "Booking cancelled — your refund is on its way."
        : "Booking cancelled."
    )
  );
});

// --- Admin ---
export const listAll = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const items = await Booking.find(filter)
    .populate("user", "name email phone")
    .populate("package", "slug title")
    .populate("hotel", "slug name city")
    .populate("guide", "name email phone")
    .populate("pickupPoint", "name city")
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  res.json(ok(items));
});

/**
 * Admin: change a booking's status. This is how a booking reaches
 * `completed` (which unlocks the customer's ability to review) or
 * `refunded` after an out-of-band Razorpay refund. Cancelling / refunding
 * releases the held seats back to the departure.
 */
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ["pending_payment", "confirmed", "completed", "cancelled", "refunded"];
  if (!allowed.includes(status)) throw ApiError.badRequest("Invalid status");

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw ApiError.notFound();

  booking.status = status;
  if (status === "refunded") booking.payment.status = "refunded";
  if (["cancelled", "refunded"].includes(status)) await releaseCapacity(booking);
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
