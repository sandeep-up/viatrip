import { Router } from "express";
import * as ctrl from "../controllers/destinationController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

router.get("/", ctrl.list);
router.get("/:slug", ctrl.getBySlug);

// Managers + admins
const manage = [authRequired, requireRole(...CONTENT_ROLES)];
router.post("/",       ...manage, ctrl.create);
router.patch("/:id",   ...manage, ctrl.update);
router.delete("/:id",  ...manage, ctrl.remove);

export default router;
