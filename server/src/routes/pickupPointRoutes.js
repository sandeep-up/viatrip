import { Router } from "express";
import * as ctrl from "../controllers/pickupPointController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { WEBSITE_ROLES } from "../config/roles.js";
import { pickupPointSchema, pickupPointUpdateSchema } from "../validators/bookingValidators.js";

const router = Router();

// Public read — boarding options for package / booking pages.
router.get("/", ctrl.list);

// Website Manager owns pickup points (website content).
router.post("/", authRequired, requireRole(...WEBSITE_ROLES), validate(pickupPointSchema), ctrl.create);
router.patch("/:id", authRequired, requireRole(...WEBSITE_ROLES), validate(pickupPointUpdateSchema), ctrl.update);
router.delete("/:id", authRequired, requireRole(...WEBSITE_ROLES), ctrl.remove);

export default router;
