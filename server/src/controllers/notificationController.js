import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import Notification from "../models/Notification.js";

/** The bell: newest first, plus the unread count in one round trip. */
export const listMine = asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json(ok({ items, unread }));
});

/** Lightweight poll for the badge — avoids shipping 50 documents every 60s. */
export const unreadCount = asyncHandler(async (req, res) => {
  const unread = await Notification.countDocuments({ user: req.user._id, read: false });
  res.json(ok({ unread }));
});

export const markRead = asyncHandler(async (req, res) => {
  // Scoped to the owner so an id from another user is a 404, not a leak.
  const doc = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true, readAt: new Date() } },
    { new: true }
  );
  if (!doc) throw ApiError.notFound("Notification not found");
  res.json(ok(doc));
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true, readAt: new Date() } }
  );
  res.json(ok(null, "All caught up"));
});
