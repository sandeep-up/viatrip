import { Router } from "express";

import authRoutes from "./authRoutes.js";
import userRoutes from "./userRoutes.js";
import destinationRoutes from "./destinationRoutes.js";
import packageRoutes from "./packageRoutes.js";
import bookingRoutes from "./bookingRoutes.js";
import miscRoutes from "./miscRoutes.js";
import uploadRoutes from "./uploadRoutes.js";
import adminRoutes from "./adminRoutes.js";
import siteContentRoutes from "./siteContentRoutes.js";
import galleryRoutes from "./galleryRoutes.js";
import faqRoutes from "./faqRoutes.js";
import reviewRoutes from "./reviewRoutes.js";
import guideRoutes from "./guideRoutes.js";
import pickupPointRoutes from "./pickupPointRoutes.js";
import slotRoutes from "./slotRoutes.js";
import couponRoutes from "./couponRoutes.js";
import refundRoutes from "./refundRoutes.js";
import hotelRoutes from "./hotelRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import assistantRoutes from "./assistantRoutes.js";

const router = Router();

router.get("/health", (_req, res) =>
  res.json({ success: true, service: "viatrip-api", uptime: process.uptime() })
);

router.use("/auth",         authRoutes);
router.use("/users",        userRoutes);
router.use("/destinations", destinationRoutes);
router.use("/packages",     packageRoutes);
router.use("/bookings",     bookingRoutes);
router.use("/pickup-points", pickupPointRoutes);
router.use("/slots",        slotRoutes);
router.use("/coupons",      couponRoutes);
router.use("/refunds",      refundRoutes);
router.use("/hotels",       hotelRoutes);
router.use("/notifications", notificationRoutes);
router.use("/reviews",      reviewRoutes);
router.use("/gallery",      galleryRoutes);
router.use("/faqs",         faqRoutes);
router.use("/guides",       guideRoutes);
router.use("/site-content", siteContentRoutes);
router.use("/uploads",      uploadRoutes);
router.use("/admin",        adminRoutes);
router.use("/assistant",    assistantRoutes); // AI trip planner (read-only)
router.use("/",             miscRoutes); // /contact, /newsletter

export default router;
