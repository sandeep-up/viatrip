import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Coupon from "../models/Coupon.js";
import Booking from "../models/Booking.js";

/**
 * Public (auth required): validate a coupon against an order and return the
 * discount WITHOUT redeeming it. The redemption happens atomically when the
 * booking is actually created, so a validated preview never burns a use.
 */
export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, packageId, subtotal } = req.body;

  const coupon = await Coupon.findOne({ code: String(code).toUpperCase().trim() });
  if (!coupon) throw ApiError.badRequest("That coupon code isn't valid.");

  const userUsage = await Booking.countDocuments({
    user: req.user._id,
    "coupon.couponId": coupon._id,
  });

  const result = coupon.evaluate({ subtotal, packageId, userUsage });
  if (!result.ok) throw ApiError.badRequest(result.message);

  res.json(
    ok(
      {
        code: coupon.code,
        description: coupon.description,
        discount: result.discount,
      },
      "Coupon applied"
    )
  );
});

// --- Website Manager CRUD ---
export const list = asyncHandler(async (_req, res) => {
  const items = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json(ok(items));
});

export const create = asyncHandler(async (req, res) => {
  try {
    const doc = await Coupon.create(req.body);
    res.status(201).json(ok(doc, "Coupon created"));
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict("A coupon with that code already exists.");
    throw err;
  }
});

export const update = asyncHandler(async (req, res) => {
  // usedCount is system-managed.
  const { usedCount, ...safe } = req.body;
  try {
    const doc = await Coupon.findByIdAndUpdate(req.params.id, safe, {
      new: true,
      runValidators: true,
    });
    if (!doc) throw ApiError.notFound("Coupon not found");
    res.json(ok(doc, "Coupon updated"));
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict("A coupon with that code already exists.");
    throw err;
  }
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Coupon.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound("Coupon not found");
  res.json(ok(null, "Coupon deleted"));
});
