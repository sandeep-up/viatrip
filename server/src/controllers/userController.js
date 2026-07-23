import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import User from "../models/User.js";

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw ApiError.notFound();
  res.json(ok(user.toPublic()));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone", "avatarUrl"];
  const patch = {};
  for (const k of allowed) if (req.body[k] !== undefined) patch[k] = req.body[k];

  const user = await User.findByIdAndUpdate(req.user._id, patch, {
    new: true,
    runValidators: true,
  });
  res.json(ok(user.toPublic(), "Profile updated"));
});

// --- Admin ---
export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find({}).sort({ createdAt: -1 }).limit(200).lean();
  res.json(ok(users));
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["active", "suspended"].includes(status)) throw ApiError.badRequest();
  const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!user) throw ApiError.notFound();
  res.json(ok(user.toPublic(), `User ${status}`));
});
