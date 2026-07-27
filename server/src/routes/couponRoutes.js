import { Router } from "express";
import * as ctrl from "../controllers/couponController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { WEBSITE_ROLES } from "../config/roles.js";
import {
  couponValidateSchema,
  couponCreateSchema,
  couponUpdateSchema,
} from "../validators/bookingValidators.js";

const router = Router();

// Customers validate a code against their order before paying (no redemption).
router.post("/validate", authRequired, validate(couponValidateSchema), ctrl.validateCoupon);

// Website Manager manages coupons (website content).
router.get("/", authRequired, requireRole(...WEBSITE_ROLES), ctrl.list);
router.post("/", authRequired, requireRole(...WEBSITE_ROLES), validate(couponCreateSchema), ctrl.create);
router.patch("/:id", authRequired, requireRole(...WEBSITE_ROLES), validate(couponUpdateSchema), ctrl.update);
router.delete("/:id", authRequired, requireRole(...WEBSITE_ROLES), ctrl.remove);

export default router;
