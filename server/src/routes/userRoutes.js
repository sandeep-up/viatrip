import { Router } from "express";
import * as ctrl from "../controllers/userController.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/me",     authRequired, ctrl.getProfile);
router.patch("/me",   authRequired, ctrl.updateProfile);

router.get("/",              authRequired, requireRole("admin"), ctrl.listUsers);
router.patch("/:id/status",  authRequired, requireRole("admin"), ctrl.setUserStatus);

export default router;
