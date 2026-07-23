import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Destination from "../models/Destination.js";
import Package from "../models/Package.js";

export const list = asyncHandler(async (_req, res) => {
  const items = await Destination.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean();
  res.json(ok(items));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const doc = await Destination.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!doc) throw ApiError.notFound("Destination not found");

  const relatedPackages = await Package.find({
    destinations: doc._id,
    isActive: true,
  })
    .select("slug title heroImageUrl duration nights price originalPrice priceOnRequest badge rating reviewCount summary highlights")
    .lean();

  res.json(ok({ ...doc, relatedPackages }));
});

// --- Admin ---
export const create = asyncHandler(async (req, res) => {
  const doc = await Destination.create(req.body);
  res.status(201).json(ok(doc, "Destination created"));
});

export const update = asyncHandler(async (req, res) => {
  const doc = await Destination.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw ApiError.notFound();
  res.json(ok(doc, "Destination updated"));
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Destination.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!doc) throw ApiError.notFound();
  res.json(ok(null, "Destination archived"));
});
