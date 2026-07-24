import ApiError from "../utils/ApiError.js";
import User from "../models/User.js";
import GuideApplication from "../models/GuideApplication.js";
import Booking from "../models/Booking.js";
import { ROLES } from "../config/roles.js";

/**
 * Submit (or resubmit after rejection) a guide application for a user.
 */
export async function submitApplication(userId, payload) {
  const existing = await GuideApplication.findOne({ user: userId });

  if (existing && existing.status === "pending") {
    throw ApiError.conflict("You already have a pending application.");
  }
  if (existing && existing.status === "approved") {
    throw ApiError.conflict("You are already an approved guide.");
  }

  // Rejected → allow a fresh submission by overwriting the old record.
  if (existing) {
    Object.assign(existing, payload, {
      status: "pending",
      rejectionReason: "",
      reviewedBy: undefined,
      reviewedAt: undefined,
    });
    await existing.save();
    return existing;
  }

  return GuideApplication.create({ ...payload, user: userId });
}

/**
 * Approve an application → promote the applicant to the `guide` role.
 * Idempotent-ish: re-approving an approved app is a no-op error.
 */
export async function approveApplication(applicationId, adminId) {
  const app = await GuideApplication.findById(applicationId);
  if (!app) throw ApiError.notFound("Application not found");
  if (app.status === "approved") throw ApiError.badRequest("Already approved");

  app.status = "approved";
  app.reviewedBy = adminId;
  app.reviewedAt = new Date();
  app.rejectionReason = "";
  await app.save();

  await User.updateOne({ _id: app.user }, { role: ROLES.GUIDE });
  return app;
}

/** Reject an application (does not change the user's role). */
export async function rejectApplication(applicationId, adminId, reason = "") {
  const app = await GuideApplication.findById(applicationId);
  if (!app) throw ApiError.notFound("Application not found");

  app.status = "rejected";
  app.reviewedBy = adminId;
  app.reviewedAt = new Date();
  app.rejectionReason = reason;
  await app.save();

  // If they were previously a guide, demote back to user on rejection.
  await User.updateOne(
    { _id: app.user, role: ROLES.GUIDE },
    { role: ROLES.USER }
  );
  return app;
}

/**
 * Suspend a guide: revokes guide privileges (role → user) but KEEPS their
 * customer account intact. Also unassigns them from future bookings.
 */
export async function suspendGuide(applicationId, adminId, reason = "") {
  const app = await GuideApplication.findById(applicationId);
  if (!app) throw ApiError.notFound("Application not found");

  app.status = "suspended";
  app.reviewedBy = adminId;
  app.reviewedAt = new Date();
  app.adminNotes = reason || app.adminNotes;
  await app.save();

  await User.updateOne({ _id: app.user }, { role: ROLES.USER });
  // Free up any upcoming bookings this guide was assigned to.
  await Booking.updateMany(
    { guide: app.user, travelDate: { $gte: new Date() } },
    { guide: null }
  );
  return app;
}

/** Un-suspend (or re-approve) a guide: restores the guide role. */
export async function unsuspendGuide(applicationId, adminId) {
  const app = await GuideApplication.findById(applicationId);
  if (!app) throw ApiError.notFound("Application not found");

  app.status = "approved";
  app.reviewedBy = adminId;
  app.reviewedAt = new Date();
  await app.save();

  await User.updateOne({ _id: app.user }, { role: ROLES.GUIDE });
  return app;
}

/** Ask the applicant for more documents/info (keeps them as a pending applicant). */
export async function requestMoreInfo(applicationId, adminId, message = "") {
  const app = await GuideApplication.findById(applicationId);
  if (!app) throw ApiError.notFound("Application not found");
  app.status = "more_info";
  app.infoRequested = message;
  app.reviewedBy = adminId;
  app.reviewedAt = new Date();
  await app.save();
  return app;
}

/**
 * AUTO-ASSIGN: for confirmed bookings whose pickup (travelDate) is within the
 * next `windowHours` and which still have no guide, assign an available guide.
 * Picks the available guide with the fewest upcoming assignments (load-balanced).
 * Returns the number of bookings assigned. Safe to run repeatedly.
 */
export async function autoAssignGuides(windowHours = 6) {
  const now = new Date();
  const cutoff = new Date(now.getTime() + windowHours * 60 * 60 * 1000);

  const pending = await Booking.find({
    status: "confirmed",
    guide: null,
    travelDate: { $gte: now, $lte: cutoff },
  }).select("_id travelDate").lean();

  if (pending.length === 0) return { assigned: 0 };

  const guides = await User.find({ role: ROLES.GUIDE, status: "active", isAvailable: true })
    .select("_id")
    .lean();
  if (guides.length === 0) {
    console.log("[auto-assign] bookings need a guide but none are available");
    return { assigned: 0 };
  }

  // Current upcoming load per guide.
  const loads = new Map(guides.map((g) => [g._id.toString(), 0]));
  const counts = await Booking.aggregate([
    { $match: { guide: { $in: guides.map((g) => g._id) }, travelDate: { $gte: now } } },
    { $group: { _id: "$guide", n: { $sum: 1 } } },
  ]);
  counts.forEach((c) => loads.set(c._id.toString(), c.n));

  let assigned = 0;
  for (const b of pending) {
    // Pick the least-loaded guide.
    let best = null;
    let bestLoad = Infinity;
    for (const [id, load] of loads) {
      if (load < bestLoad) { best = id; bestLoad = load; }
    }
    if (!best) break;
    await Booking.updateOne({ _id: b._id }, { guide: best });
    loads.set(best, bestLoad + 1);
    assigned += 1;
    console.log(`[auto-assign] booking ${b._id} → guide ${best}`);
  }
  console.log(`[auto-assign] assigned ${assigned} booking(s)`);
  return { assigned };
}
