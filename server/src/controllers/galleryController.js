import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import GalleryImage from "../models/GalleryImage.js";
import { deleteFromCloudinary } from "../services/uploadService.js";

/**
 * Public: active gallery images, grouped-friendly (sorted by album + order).
 * Optional ?album= filter.
 */
export const listGallery = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.album) filter.album = req.query.album;
  const items = await GalleryImage.find(filter).sort({ album: 1, order: 1, createdAt: 1 }).lean();
  res.json(ok(items));
});

// --- Admin ---
export const listAllGallery = asyncHandler(async (_req, res) => {
  const items = await GalleryImage.find({}).sort({ album: 1, order: 1 }).lean();
  res.json(ok(items));
});

export const createGalleryImage = asyncHandler(async (req, res) => {
  const doc = await GalleryImage.create(req.body);
  res.status(201).json(ok(doc, "Image added"));
});

export const updateGalleryImage = asyncHandler(async (req, res) => {
  const doc = await GalleryImage.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw ApiError.notFound();
  res.json(ok(doc, "Image updated"));
});

export const deleteGalleryImage = asyncHandler(async (req, res) => {
  const doc = await GalleryImage.findById(req.params.id);
  if (!doc) throw ApiError.notFound();
  if (doc.publicId) await deleteFromCloudinary(doc.publicId);
  await doc.deleteOne();
  res.json(ok(null, "Image deleted"));
});

/** Bulk reorder: body = [{ id, order }]. */
export const reorderGallery = asyncHandler(async (req, res) => {
  const updates = Array.isArray(req.body?.items) ? req.body.items : [];
  await Promise.all(
    updates.map((u) => GalleryImage.updateOne({ _id: u.id }, { order: u.order }))
  );
  res.json(ok(null, "Order updated"));
});
