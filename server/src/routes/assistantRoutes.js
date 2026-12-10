import { Router } from "express";

import * as ctrl from "../controllers/assistantController.js";
import { optionalAuth } from "../middleware/optionalAuth.js";
import { createAssistantLimiters } from "../middleware/assistantLimits.js";
import { validate } from "../middleware/validate.js";
import { chatSchema } from "../validators/assistantValidators.js";
import ApiError from "../utils/ApiError.js";

const router = Router();

const MAX_BODY_BYTES = 32 * 1024;

/** The app-wide JSON parser allows 1 MB; chat requests never need that much. */
function limitBodySize(req, _res, next) {
  const len = Number(req.headers["content-length"] || 0);
  if (len > MAX_BODY_BYTES) return next(new ApiError(413, "Message too large."));
  next();
}

router.get("/status", ctrl.status);

router.post(
  "/chat",
  limitBodySize,
  optionalAuth,
  ...createAssistantLimiters(),
  validate(chatSchema),
  ctrl.chat
);

export default router;
