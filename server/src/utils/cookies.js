import env from "../config/env.js";

/**
 * Cookie options used for the refresh token cookie. Kept in one place so
 * `set` and `clear` stay in sync (mismatched attrs cause `clear` to silently
 * fail in some browsers).
 */
function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? "none" : "lax",
    path: "/",
    domain: env.jwt.cookieDomain,
  };
}

export function setRefreshCookie(res, token) {
  res.cookie("refresh_token", token, {
    ...baseCookieOptions(),
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30d
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie("refresh_token", baseCookieOptions());
}
