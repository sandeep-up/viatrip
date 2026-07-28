import { Router } from "express";
import * as ctrl from "../controllers/reviewController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { reviewSubmitSchema } from "../validators/bookingValidators.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

// Public
router.get("/featured", ctrl.listFeaturedReviews);
router.get("/package/:slug", ctrl.listPackageReviews);
router.get("/hotel/:slug", ctrl.listHotelReviews);

// Customer (auth)
router.post("/",           authRequired, validate(reviewSubmitSchema), ctrl.submitReview);
router.get("/mine",        authRequired, ctrl.listMyReviews);
router.get("/reviewable",  authRequired, ctrl.listReviewablePackages);

// Managers + admins
const admin = [authRequired, requireRole(...CONTENT_ROLES)];
router.get("/",       ...admin, ctrl.listAllReviews);
router.patch("/:id",  ...admin, ctrl.moderateReview);
router.delete("/:id", ...admin, ctrl.deleteReview);

export default router;
