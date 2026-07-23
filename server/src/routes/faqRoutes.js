import { Router } from "express";
import * as ctrl from "../controllers/faqController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

router.get("/", ctrl.listFaqs);

// Managers + admins
const admin = [authRequired, requireRole(...CONTENT_ROLES)];
router.get("/all",    ...admin, ctrl.listAllFaqs);
router.post("/",      ...admin, ctrl.createFaq);
router.patch("/:id",  ...admin, ctrl.updateFaq);
router.delete("/:id", ...admin, ctrl.deleteFaq);

export default router;
