import ApiError from "../utils/ApiError.js";
import { verifyAccessToken } from "../utils/jwt.js";
import User from "../models/User.js";

/**
 * Extracts an access token from either the Authorization header or the
 * `access_token` cookie (in that order).
 */
function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) return header.slice(7);
  if (req.cookies?.access_token) return req.cookies.access_token;
  return null;
}

/**
 * Populates `req.user` with the authenticated user document.
 * Rejects with 401 on any failure so consumers can just `throw`.
 */
export async function authRequired(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw ApiError.unauthorized("Authentication required");

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).lean();
    if (!user || user.status !== "active") {
      throw ApiError.unauthorized("Account is inactive");
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      return next(ApiError.unauthorized("Invalid or expired token"));
    }
    next(err);
  }
}

/**
 * Role guard. Use after authRequired.
 * Example: router.get("/admin", authRequired, requireRole("admin"), handler)
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
}
