import { Router } from "express";

import * as ctrl from "../controllers/adminController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

// Dashboard stats + contact inbox are content operations (managers + admins).
router.use(authRequired, requireRole(...CONTENT_ROLES));

router.get("/stats", ctrl.getDashboardStats);
router.get("/contacts", ctrl.listContactMessages);
router.patch("/contacts/:id/handled", ctrl.markContactHandled);

export default router;
