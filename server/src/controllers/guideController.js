import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import User from "../models/User.js";
import GuideApplication from "../models/GuideApplication.js";
import Booking from "../models/Booking.js";
import * as guideService from "../services/guideService.js";

// ---------------------------------------------------------------------------
// Applicant (any authenticated user)
// ---------------------------------------------------------------------------

export const apply = asyncHandler(async (req, res) => {
  if (!req.user.emailVerified) {
    throw ApiError.forbidden("Please verify your email before applying as a guide.");
  }
  const app = await guideService.submitApplication(req.user._id, req.body);
  res.status(201).json(ok(app, "Application submitted — pending admin review."));
});

export const myApplication = asyncHandler(async (req, res) => {
  const app = await GuideApplication.findOne({ user: req.user._id }).lean();
  res.json(ok(app)); // null if none
});

// ---------------------------------------------------------------------------
// Guide (role: guide) — their assigned work
// ---------------------------------------------------------------------------

export const myAssignedBookings = asyncHandler(async (req, res) => {
  const items = await Booking.find({ guide: req.user._id })
    .populate("package", "slug title heroImageUrl duration")
    .populate("user", "name email phone")
    .sort({ travelDate: 1 })
    .lean();
  res.json(ok(items));
});

export const myGuideProfile = asyncHandler(async (req, res) => {
  const app = await GuideApplication.findOne({ user: req.user._id, status: "approved" }).lean();
  res.json(ok(app));
});

// ---------------------------------------------------------------------------
// Admin — application review + guide directory
// ---------------------------------------------------------------------------

export const listApplications = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const apps = await GuideApplication.find(filter)
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .limit(300);
  // Full Aadhaar visible to admins reviewing (they need it for verification).
  res.json(ok(apps));
});

export const reviewApplication = asyncHandler(async (req, res) => {
  const { action, reason } = req.body;
  const app =
    action === "approve"
      ? await guideService.approveApplication(req.params.id, req.user._id)
      : await guideService.rejectApplication(req.params.id, req.user._id, reason);
  res.json(ok(app, action === "approve" ? "Guide approved" : "Application rejected"));
});

/** Directory of active guides — used to populate the assign-guide dropdown. */
export const listGuides = asyncHandler(async (_req, res) => {
  const guides = await User.find({ role: "guide", status: "active" })
    .select("name email phone avatarUrl")
    .sort({ name: 1 })
    .lean();

  // Attach the approved profile (city, languages) for nicer display.
  const apps = await GuideApplication.find({
    user: { $in: guides.map((g) => g._id) },
    status: "approved",
  })
    .select("user city languages experienceYears photoUrl")
    .lean();
  const byUser = Object.fromEntries(apps.map((a) => [a.user.toString(), a]));

  const enriched = guides.map((g) => ({ ...g, profile: byUser[g._id.toString()] || null }));
  res.json(ok(enriched));
});
