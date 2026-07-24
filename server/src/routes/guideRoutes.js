import { Router } from "express";

import * as ctrl from "../controllers/guideController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { applyGuideSchema, reviewApplicationSchema } from "../validators/guideValidators.js";
import { ADMIN_ONLY, BUSINESS_ROLES, ROLES } from "../config/roles.js";

const router = Router();

// --- Applicant (any authenticated user) ---
router.post("/apply", authRequired, validate(applyGuideSchema), ctrl.apply);
router.get("/my-application", authRequired, ctrl.myApplication);

// --- Guide (approved) ---
router.get("/my-bookings",  authRequired, requireRole(ROLES.GUIDE), ctrl.myAssignedBookings);
router.get("/my-profile",   authRequired, requireRole(ROLES.GUIDE), ctrl.myGuideProfile);
router.patch("/availability", authRequired, requireRole(ROLES.GUIDE), ctrl.setAvailability);

// --- Directory (admin, for booking → guide assignment) ---
router.get("/", authRequired, requireRole(...BUSINESS_ROLES), ctrl.listGuides);

// --- Application review (admin only) ---
router.get("/applications", authRequired, requireRole(...ADMIN_ONLY), ctrl.listApplications);
router.patch(
  "/applications/:id",
  authRequired,
  requireRole(...ADMIN_ONLY),
  validate(reviewApplicationSchema),
  ctrl.reviewApplication
);

export default router;
