import { Router } from "express";
import * as ctrl from "../controllers/notificationController.js";
import { authRequired } from "../middleware/auth.js";

const router = Router();

// Every notification belongs to a signed-in user.
router.use(authRequired);

router.get("/", ctrl.listMine);
// Declared before any `/:id` route so it isn't captured as an id.
router.get("/unread-count", ctrl.unreadCount);
router.post("/read-all", ctrl.markAllRead);
router.patch("/:id/read", ctrl.markRead);

export default router;
