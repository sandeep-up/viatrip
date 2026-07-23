import { Router } from "express";

import { authRequired } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import { uploadToCloudinary } from "../services/uploadService.js";

const router = Router();

/**
 * Authenticated image upload. Accepts a single field `image` (multipart/form-data).
 * Any signed-in user may upload (content managers for site media; users for
 * guide-application documents). Returns { url, publicId } — it attaches to
 * nothing on its own; the caller stores the URL where it belongs.
 */
router.post(
  "/image",
  authRequired,
  uploadImage.single("image"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw ApiError.badRequest("No file uploaded");
    const result = await uploadToCloudinary(req.file.path, "viatrip");
    res.status(201).json(ok(result, "Uploaded"));
  })
);

export default router;
