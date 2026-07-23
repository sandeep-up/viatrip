import ApiError from "../utils/ApiError.js";
import User from "../models/User.js";
import GuideApplication from "../models/GuideApplication.js";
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
