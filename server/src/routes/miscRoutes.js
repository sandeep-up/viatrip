import { Router } from "express";
import rateLimit from "express-rate-limit";

import * as ctrl from "../controllers/miscController.js";
import { validate } from "../middleware/validate.js";
import { contactSchema, newsletterSchema } from "../validators/miscValidators.js";

const router = Router();

// Public form submissions get their own bucket to blunt spam.
const publicLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/contact",   publicLimiter, validate(contactSchema),   ctrl.submitContact);
router.post("/newsletter",publicLimiter, validate(newsletterSchema),ctrl.subscribeNewsletter);

export default router;
