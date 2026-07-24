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
function respondWithSession(res, session, message) {
  const { user, accessToken, refreshToken, ...extra } = session;
  setRefreshCookie(res, refreshToken);
  return res.status(200).json(ok({ user, accessToken, ...extra }, message));
}

export const register = asyncHandler(async (req, res) => {
  const session = await authService.register(req.body);
  respondWithSession(res, session, "Account created — please verify your email");
});

export const sendVerification = asyncHandler(async (req, res) => {
  const { channel } = req.body;
  const result = await authService.sendVerificationOtp(req.user._id, channel);
  res.json(ok(result, "Verification code sent"));
});

export const confirmVerification = asyncHandler(async (req, res) => {
  const { channel, code } = req.body;
  const user = await authService.confirmVerificationOtp(req.user._id, channel, code);
  res.json(ok({ user }, "Verified successfully"));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body);
  res.json(ok(null, "If an account exists for that email, a reset code has been sent."));
});

export const resetPassword = asyncHandler(async (req, res) => {
  const session = await authService.resetPassword(req.body);
  respondWithSession(res, session, "Password reset — you're signed in");
});

export const googleLogin = asyncHandler(async (req, res) => {
  const session = await authService.loginWithGoogle(req.body);
  respondWithSession(res, session, "Signed in with Google");
});

/** Public: lets the frontend know if/which Google client to render. */
export const googleConfig = asyncHandler(async (_req, res) => {
  res.json(ok({ clientId: process.env.GOOGLE_CLIENT_ID || "" }));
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
