import { Router } from "express";
import * as ctrl from "../controllers/hotelController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

// --- Public ---
// `/cities` and `/admin` are declared before `/:slug` so they aren't swallowed
// by the slug parameter.
router.get("/", ctrl.list);
router.get("/cities", ctrl.cities);
router.get("/admin/all", authRequired, requireRole(...CONTENT_ROLES), ctrl.listAllAdmin);
router.get("/:slug", ctrl.getBySlug);
router.get("/:slug/availability", ctrl.availability);

// --- Manager (hotels are website content) ---
router.post("/", authRequired, requireRole(...CONTENT_ROLES), ctrl.create);
router.put("/:id", authRequired, requireRole(...CONTENT_ROLES), ctrl.update);
router.delete("/:id", authRequired, requireRole(...CONTENT_ROLES), ctrl.remove);

export default router;
