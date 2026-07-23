import { Router } from "express";
import * as ctrl from "../controllers/galleryController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

router.get("/", ctrl.listGallery);

// Managers + admins
const admin = [authRequired, requireRole(...CONTENT_ROLES)];
router.get("/all",        ...admin, ctrl.listAllGallery);
router.post("/",          ...admin, ctrl.createGalleryImage);
router.patch("/reorder",  ...admin, ctrl.reorderGallery);
router.patch("/:id",      ...admin, ctrl.updateGalleryImage);
router.delete("/:id",     ...admin, ctrl.deleteGalleryImage);

export default router;
