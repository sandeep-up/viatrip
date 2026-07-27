import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Slot from "../models/Slot.js";
import Package from "../models/Package.js";

/** Add seat-availability fields to a lean slot (virtuals don't survive .lean()). */
function withSeats(slot) {
  const available = Math.max((slot.capacity || 0) - (slot.seatsBooked || 0), 0);
  return { ...slot, seatsAvailable: available, isSoldOut: available <= 0 };
}

/**
 * Public: upcoming, bookable departures for a package (by id or slug).
 * Only open, future slots that still have seats are returned to customers.
 */
export const listForPackage = asyncHandler(async (req, res) => {
  const { packageId } = req.params;

  let pkgId = packageId;
  if (!/^[0-9a-fA-F]{24}$/.test(packageId)) {
    const pkg = await Package.findOne({ slug: packageId }).select("_id").lean();
    if (!pkg) throw ApiError.notFound("Package not found");
    pkgId = pkg._id;
  }

  const slots = await Slot.find({
    package: pkgId,
    status: "open",
    date: { $gte: new Date() },
  })
    .populate("pickupPoints", "name city reportingTime")
    .sort({ date: 1 })
    .lean();

  // Hide sold-out departures from the customer-facing list.
  const bookable = slots.map(withSeats).filter((s) => s.seatsAvailable > 0);
  res.json(ok(bookable));
});

/**
 * Public: a single slot, used to re-validate availability before checkout.
 */
export const getOne = asyncHandler(async (req, res) => {
  const slot = await Slot.findById(req.params.id)
    .populate("pickupPoints", "name city address reportingTime mapUrl")
    .lean();
  if (!slot) throw ApiError.notFound("Departure not found");
  res.json(ok(withSeats(slot)));
});

// --- Website Manager CRUD ---
export const listAllForPackage = asyncHandler(async (req, res) => {
  const slots = await Slot.find({ package: req.params.packageId })
    .populate("pickupPoints", "name city")
    .sort({ date: 1 })
    .lean();
  res.json(ok(slots.map(withSeats)));
});

export const create = asyncHandler(async (req, res) => {
  const pkg = await Package.findById(req.body.package).select("_id").lean();
  if (!pkg) throw ApiError.badRequest("Unknown package");

  try {
    const doc = await Slot.create(req.body);
    res.status(201).json(ok(doc, "Departure created"));
  } catch (err) {
    if (err.code === 11000) {
      throw ApiError.conflict("A departure already exists for this package on that date.");
    }
    throw err;
  }
});

export const update = asyncHandler(async (req, res) => {
  const slot = await Slot.findById(req.params.id);
  if (!slot) throw ApiError.notFound("Departure not found");

  // Guard: capacity can't drop below seats already booked.
  if (req.body.capacity != null && req.body.capacity < slot.seatsBooked) {
    throw ApiError.badRequest(
      `Capacity can't be below the ${slot.seatsBooked} seat(s) already booked.`
    );
  }

  // seatsBooked is system-managed — never let it be set directly via the API.
  const { seatsBooked, ...safe } = req.body;
  Object.assign(slot, safe);
  await slot.save();
  res.json(ok(slot, "Departure updated"));
});

export const remove = asyncHandler(async (req, res) => {
  const slot = await Slot.findById(req.params.id);
  if (!slot) throw ApiError.notFound("Departure not found");
  if (slot.seatsBooked > 0) {
    throw ApiError.badRequest(
      "This departure has bookings and can't be deleted. Close it instead."
    );
  }
  await slot.deleteOne();
  res.json(ok(null, "Departure removed"));
});
