import { Router } from "express";
import * as ctrl from "../controllers/bookingController.js";
import { authRequired, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createBookingSchema,
  createHotelBookingSchema,
  verifyPaymentSchema,
} from "../validators/bookingValidators.js";
import { BUSINESS_ROLES } from "../config/roles.js";

const router = Router();

router.use(authRequired);

router.post("/",         validate(createBookingSchema),  ctrl.createBooking);
router.post("/hotel",    validate(createHotelBookingSchema), ctrl.createHotelBooking);
router.post("/verify",   validate(verifyPaymentSchema),  ctrl.verifyPayment);

router.get("/mine",      ctrl.listMyBookings);
router.get("/mine/:id",  ctrl.getMyBooking);
router.get("/mine/:id/voucher", ctrl.getMyVoucher);
router.get("/mine/:id/cancellation-quote", ctrl.getCancellationQuote);
router.post("/mine/:id/cancel", ctrl.cancelMyBooking);

// Booking operations are business/admin — managers do not manage bookings.
router.get("/", requireRole(...BUSINESS_ROLES), ctrl.listAll);
router.patch("/:id/status",       requireRole(...BUSINESS_ROLES), ctrl.updateBookingStatus);
router.patch("/:id/assign-guide", requireRole(...BUSINESS_ROLES), ctrl.assignGuide);

export default router;
