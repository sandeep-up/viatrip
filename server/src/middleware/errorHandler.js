import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

/**
 * Global error handler. Normalises any thrown object into a consistent
 * JSON envelope. Never leak stack traces in production.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Mongoose validation
  if (err?.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ success: false, message: "Validation failed", details });
  }

  // Mongoose cast (bad ObjectId, etc.)
  if (err?.name === "CastError") {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  // Duplicate key
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] ?? "field";
    return res.status(409).json({
      success: false,
      message: `Duplicate ${field}: already exists`,
    });
  }

  // JWT
  if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }

  // Multer
  if (err?.name === "MulterError") {
    return res.status(400).json({ success: false, message: err.message });
  }

  // Our own typed errors
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details && { details: err.details }),
    });
  }

  // Fallback
  console.error("[unhandled]", err);
  const status = err?.statusCode ?? 500;
  res.status(status).json({
    success: false,
    message: err?.message || "Internal server error",
    ...(env.isProd ? {} : { stack: err?.stack }),
  });
}
