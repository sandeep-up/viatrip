import jwt from "jsonwebtoken";
import env from "../config/env.js";

/**
 * Two-token flow:
 *  - `access`  → short-lived, sent as Bearer or in an httpOnly cookie
 *  - `refresh` → long-lived, httpOnly cookie only, used to mint new access
 */

export function signAccessToken(payload) {
  return jwt.sign(payload, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpires });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpires });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.accessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret);
}
