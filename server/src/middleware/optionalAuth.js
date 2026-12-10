import { verifyAccessToken } from "../utils/jwt.js";
import User from "../models/User.js";

/**
 * Like authRequired, but never rejects: if a valid access token is present,
 * `req.user` is populated; otherwise the request continues anonymously.
 * An invalid/expired token is simply ignored (treated as a guest).
 */
export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization;
    const token =
      header && header.startsWith("Bearer ") ? header.slice(7) : req.cookies?.access_token || null;
    if (!token) return next();

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).select("_id role status").lean();
    if (user && user.status === "active") req.user = user;
  } catch {
    // Guest.
  }
  next();
}
