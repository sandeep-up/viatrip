import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import ApiError from "../utils/ApiError.js";

/**
 * Local disk storage — used as a staging step before we push to Cloudinary
 * inside the upload service. Files land in `/uploads`, are streamed to
 * Cloudinary, and then removed.
 */
const uploadDir = path.resolve("uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const stamp = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${stamp}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const imageFilter = (_req, file, cb) => {
  const allowed = /^image\/(png|jpe?g|webp|gif)$/;
  if (!allowed.test(file.mimetype)) {
    return cb(ApiError.badRequest("Only image files are allowed"));
  }
  cb(null, true);
};

export const uploadImage = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
