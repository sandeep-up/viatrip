import { Router } from "express";
import * as ctrl from "../controllers/bookingController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createBookingSchema, verifyPaymentSchema } from "../validators/bookingValidators.js";
import { CONTENT_ROLES } from "../config/roles.js";

const router = Router();

router.use(authRequired);

router.post("/",         validate(createBookingSchema),  ctrl.createBooking);
router.post("/verify",   validate(verifyPaymentSchema),  ctrl.verifyPayment);

router.get("/mine",      ctrl.listMyBookings);
router.get("/mine/:id",  ctrl.getMyBooking);
router.post("/mine/:id/cancel", ctrl.cancelMyBooking);

// Managers + admins
router.get("/", requireRole(...CONTENT_ROLES), ctrl.listAll);
router.patch("/:id/status",       requireRole(...CONTENT_ROLES), ctrl.updateBookingStatus);
router.patch("/:id/assign-guide", requireRole(...CONTENT_ROLES), ctrl.assignGuide);

export default router;
