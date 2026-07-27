import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import PickupPoint from "../models/PickupPoint.js";

/**
 * Public: list active pickup points, optionally filtered by city.
 * Used to render boarding options on package / booking pages.
 */
export const list = asyncHandler(async (req, res) => {
  const filter = {};
  // Managers viewing the admin list pass ?all=true to include inactive points.
  if (req.query.all !== "true") filter.isActive = true;
  if (req.query.city) filter.city = new RegExp(`^${req.query.city}$`, "i");

  const items = await PickupPoint.find(filter).sort({ city: 1, name: 1 }).lean();
  res.json(ok(items));
});

// --- Website Manager CRUD ---
export const create = asyncHandler(async (req, res) => {
  const doc = await PickupPoint.create(req.body);
  res.status(201).json(ok(doc, "Pickup point created"));
});

export const update = asyncHandler(async (req, res) => {
  const doc = await PickupPoint.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw ApiError.notFound("Pickup point not found");
  res.json(ok(doc, "Pickup point updated"));
});

export const remove = asyncHandler(async (req, res) => {
  // Soft-delete: pickup points may be referenced by historical bookings.
  const doc = await PickupPoint.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!doc) throw ApiError.notFound("Pickup point not found");
  res.json(ok(null, "Pickup point archived"));
});
