import ApiError from "../utils/ApiError.js";
import User from "../models/User.js";
import { signAccessToken, signRefreshToken } from "../utils/jwt.js";
import { requestOtp, verifyOtp } from "./otpService.js";

/**
 * Encapsulates all identity-related side-effects so controllers can stay
 * thin. Returns { user, accessToken, refreshToken } from anywhere a session
 * is issued.
 */

function issueTokens(user) {
  const payload = { sub: user._id.toString(), role: user.role, v: user.refreshTokenVersion };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

/** Register a new user with email + password. */
export async function register({ name, email, password, phone }) {
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict("An account with this email already exists");

  const user = new User({ name, email, phone });
  await user.setPassword(password);
  await user.save();

  return { user: user.toPublic(), ...issueTokens(user) };
}

/** Login with email + password. */
export async function loginWithPassword({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await user.verifyPassword(password))) {
    throw ApiError.unauthorized("Incorrect email or password");
  }
  if (user.status !== "active") throw ApiError.forbidden("Account is suspended");

  return { user: user.toPublic(), ...issueTokens(user) };
}

/** Kick off an OTP-based login (email or phone). */
export async function beginOtpLogin({ channel, destination }) {
  if (channel === "email" && !/^\S+@\S+\.\S+$/.test(destination)) {
    throw ApiError.badRequest("Please provide a valid email address");
  }
  if (channel === "phone" && !/^\+?[0-9]{8,15}$/.test(destination)) {
    throw ApiError.badRequest("Please provide a valid phone number");
  }
  // Look up an existing user (or create a shell we'll fill on verify).
  const query = channel === "email" ? { email: destination } : { phone: destination };
  const user = await User.findOne(query);
  await requestOtp({ channel, destination, purpose: "login", userName: user?.name });
  return { pending: true };
}

/** Complete an OTP-based login by verifying the code. */
export async function completeOtpLogin({ channel, destination, code, name }) {
  await verifyOtp({ channel, destination, purpose: "login", code });

  const query = channel === "email" ? { email: destination } : { phone: destination };
  let user = await User.findOne(query);
  if (!user) {
    // First-time user — create a shell account. Name is optional; we fall
    // back to "Yatri" so the record is valid until they fill their profile.
    user = await User.create({
      ...query,
      name: name || "Yatri",
      [`${channel}Verified`]: true,
    });
  } else if (!user[`${channel}Verified`]) {
    user[`${channel}Verified`] = true;
    await user.save();
  }

  return { user: user.toPublic(), ...issueTokens(user) };
}

/** Refresh an access token from a valid refresh token payload. */
export async function refreshSession(payload) {
  const user = await User.findById(payload.sub);
  if (!user || user.status !== "active") throw ApiError.unauthorized();
  if (payload.v !== user.refreshTokenVersion) throw ApiError.unauthorized("Session expired");
  return { user: user.toPublic(), ...issueTokens(user) };
}

/** Bumps the refresh token version, invalidating all refresh tokens. */
export async function logoutEverywhere(userId) {
  await User.updateOne({ _id: userId }, { $inc: { refreshTokenVersion: 1 } });
}
