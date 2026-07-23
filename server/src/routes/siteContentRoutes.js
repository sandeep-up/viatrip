import { Router } from "express";
import * as ctrl from "../controllers/siteContentController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

router.get("/", ctrl.getSiteContent);
router.put("/", authRequired, requireRole(...CONTENT_ROLES), ctrl.updateSiteContent);

export default router;
