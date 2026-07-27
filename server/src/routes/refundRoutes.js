import { Router } from "express";
import * as ctrl from "../controllers/refundController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { BUSINESS_ROLES } from "../config/roles.js";

const router = Router();

router.use(authRequired);

// Customer: their own refunds.
router.get("/mine", ctrl.listMine);

// Refunds are business operations — Admin only, managers excluded.
router.get("/", requireRole(...BUSINESS_ROLES), ctrl.listAll);
router.get("/audit", requireRole(...BUSINESS_ROLES), ctrl.listAuditLogs);
router.post("/:id/approve", requireRole(...BUSINESS_ROLES), ctrl.approve);
router.post("/:id/retry", requireRole(...BUSINESS_ROLES), ctrl.retry);
router.post("/:id/reject", requireRole(...BUSINESS_ROLES), ctrl.reject);

export default router;
