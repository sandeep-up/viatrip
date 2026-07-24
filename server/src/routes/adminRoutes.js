import { Router } from "express";

import * as ctrl from "../controllers/adminController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { STAFF_ROLES, BUSINESS_ROLES } from "../config/roles.js";

const router = Router();

router.use(authRequired);

// Dashboard overview is visible to both staff roles (each sees relevant metrics).
router.get("/stats", requireRole(...STAFF_ROLES), ctrl.getDashboardStats);

// Contact-form submissions are customer complaints → business/admin.
router.get("/contacts", requireRole(...BUSINESS_ROLES), ctrl.listContactMessages);
router.patch("/contacts/:id/handled", requireRole(...BUSINESS_ROLES), ctrl.markContactHandled);

export default router;
