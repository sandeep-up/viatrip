import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import { setRefreshCookie, clearRefreshCookie } from "../utils/cookies.js";
import { verifyRefreshToken } from "../utils/jwt.js";

import * as authService from "../services/authService.js";

/**
 * Every issued session sends the refresh token as an httpOnly cookie AND
 * returns the access token in the body — the client keeps it in memory.
 */
function respondWithSession(res, { user, accessToken, refreshToken }, message) {
  setRefreshCookie(res, refreshToken);
  return res.status(200).json(ok({ user, accessToken }, message));
}

export const register = asyncHandler(async (req, res) => {
  const session = await authService.register(req.body);
  respondWithSession(res, session, "Account created");
});

export const login = asyncHandler(async (req, res) => {
  const session = await authService.loginWithPassword(req.body);
  respondWithSession(res, session, "Welcome back");
});

export const beginOtp = asyncHandler(async (req, res) => {
  await authService.beginOtpLogin(req.body);
  res.json(ok(null, "Verification code sent"));
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const session = await authService.completeOtpLogin(req.body);
  respondWithSession(res, session, "Signed in");
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refresh_token;
  if (!token) throw ApiError.unauthorized("No refresh token");
  const payload = verifyRefreshToken(token);
  const session = await authService.refreshSession(payload);
  respondWithSession(res, session, "Session refreshed");
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) await authService.logoutEverywhere(req.user._id);
  clearRefreshCookie(res);
  res.json(ok(null, "Logged out"));
});

export const me = asyncHandler(async (req, res) => {
  res.json(ok({ user: req.user }));
});
