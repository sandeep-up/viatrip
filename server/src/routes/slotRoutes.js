import { Router } from "express";
import * as ctrl from "../controllers/slotController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { WEBSITE_ROLES } from "../config/roles.js";
import { slotCreateSchema, slotUpdateSchema } from "../validators/bookingValidators.js";

const router = Router();

// Public reads — departures for a package (id or slug) + single slot re-check.
router.get("/package/:packageId", ctrl.listForPackage);
router.get("/:id", ctrl.getOne);

// Website Manager manages departures (website content).
router.get("/package/:packageId/all", authRequired, requireRole(...WEBSITE_ROLES), ctrl.listAllForPackage);
router.post("/", authRequired, requireRole(...WEBSITE_ROLES), validate(slotCreateSchema), ctrl.create);
router.patch("/:id", authRequired, requireRole(...WEBSITE_ROLES), validate(slotUpdateSchema), ctrl.update);
router.delete("/:id", authRequired, requireRole(...WEBSITE_ROLES), ctrl.remove);

export default router;
