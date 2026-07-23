import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Faq from "../models/Faq.js";

/** Public: active FAQs sorted by display order. */
export const listFaqs = asyncHandler(async (_req, res) => {
  const items = await Faq.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
  res.json(ok(items));
});

// --- Admin ---
export const listAllFaqs = asyncHandler(async (_req, res) => {
  const items = await Faq.find({}).sort({ order: 1 }).lean();
  res.json(ok(items));
});

export const createFaq = asyncHandler(async (req, res) => {
  const doc = await Faq.create(req.body);
  res.status(201).json(ok(doc, "FAQ created"));
});

export const updateFaq = asyncHandler(async (req, res) => {
  const doc = await Faq.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw ApiError.notFound();
  res.json(ok(doc, "FAQ updated"));
});

export const deleteFaq = asyncHandler(async (req, res) => {
  const doc = await Faq.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound();
  res.json(ok(null, "FAQ deleted"));
});
