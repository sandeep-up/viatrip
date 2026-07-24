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

/**
 * Register a new user with email + password. The account is created
 * UNVERIFIED and an email OTP is sent immediately. The user is logged in but
 * must verify their email before they can book (enforced at booking time).
 */
export async function register({ name, email, password, phone }) {
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict("An account with this email already exists");
  if (phone) {
    const phoneTaken = await User.findOne({ phone });
    if (phoneTaken) throw ApiError.conflict("An account with this phone number already exists");
  }

  const user = new User({ name, email, phone, emailVerified: false });
  await user.setPassword(password);
  await user.save();

  // Fire the email verification code (non-fatal if SMTP hiccups).
  try {
    await requestOtp({ channel: "email", destination: email, purpose: "verify", userName: name });
  } catch (err) {
    console.error("[auth] failed to send verification email:", err.message);
  }

  return { user: user.toPublic(), ...issueTokens(user), requiresEmailVerification: true };
}

/**
 * Send (or resend) a verification OTP for the logged-in user's email or phone.
 */
export async function sendVerificationOtp(userId, channel) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound();

  if (channel === "email") {
    if (user.emailVerified) throw ApiError.badRequest("Email is already verified");
    if (!user.email) throw ApiError.badRequest("No email on file");
    await requestOtp({ channel: "email", destination: user.email, purpose: "verify", userName: user.name });
    return { channel, destination: user.email };
  }
  if (channel === "phone") {
    if (user.phoneVerified) throw ApiError.badRequest("Phone is already verified");
    if (!user.phone) throw ApiError.badRequest("Add a phone number to your profile first");
    await requestOtp({ channel: "phone", destination: user.phone, purpose: "verify", userName: user.name });
    return { channel, destination: user.phone };
  }
  throw ApiError.badRequest("Invalid channel");
}

/** Confirm a verification OTP and mark email/phone verified. */
export async function confirmVerificationOtp(userId, channel, code) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound();

  const destination = channel === "email" ? user.email : user.phone;
  if (!destination) throw ApiError.badRequest("Nothing to verify");

  await verifyOtp({ channel, destination, purpose: "verify", code });

  if (channel === "email") user.emailVerified = true;
  else user.phoneVerified = true;
  await user.save();

  return user.toPublic();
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

/**
 * Complete an OTP-based login/signup by verifying the code. If the email is
 * new, an account is created and the email is marked verified (the OTP proves
 * ownership). Optional `phone` is saved on first signup (unverified).
 */
export async function completeOtpLogin({ channel, destination, code, name, phone }) {
  await verifyOtp({ channel, destination, purpose: "login", code });

  const query = channel === "email" ? { email: destination } : { phone: destination };
  let user = await User.findOne(query);
  let isNew = false;
  if (!user) {
    isNew = true;
    // First-time signup via OTP. Email OTP proves email ownership → verified.
    const doc = { ...query, name: name || "Yatri", [`${channel}Verified`]: true };
    // Attach a phone at signup if provided and not already taken.
    if (channel === "email" && phone && /^\+?[0-9]{8,15}$/.test(phone)) {
      const phoneTaken = await User.findOne({ phone });
      if (!phoneTaken) doc.phone = phone;
    }
    user = await User.create(doc);
  } else if (!user[`${channel}Verified`]) {
    user[`${channel}Verified`] = true;
    await user.save();
  }

  return { user: user.toPublic(), ...issueTokens(user), isNew };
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

// ---------------------------------------------------------------------------
// Forgot / reset password (via email OTP)
// ---------------------------------------------------------------------------

/**
 * Send a password-reset OTP to the email — but only if an account exists.
 * Always resolves the same way so we don't reveal which emails are registered.
 */
export async function requestPasswordReset({ email }) {
  const user = await User.findOne({ email });
  if (user) {
    await requestOtp({ channel: "email", destination: email, purpose: "reset", userName: user.name });
  }
  return { sent: true };
}

/** Verify the reset OTP and set a new password (also signs out old sessions). */
export async function resetPassword({ email, code, password }) {
  const user = await User.findOne({ email });
  if (!user) throw ApiError.badRequest("Invalid or expired reset code");

  await verifyOtp({ channel: "email", destination: email, purpose: "reset", code });

  await user.setPassword(password);
  user.emailVerified = true; // proving email ownership via the code
  user.refreshTokenVersion = (user.refreshTokenVersion || 0) + 1;
  await user.save();

  return { user: user.toPublic(), ...issueTokens(user) };
}

// ---------------------------------------------------------------------------
// Google sign-in
// ---------------------------------------------------------------------------

/**
 * Verify a Google ID token and log the user in (creating an account on first
 * sign-in). Email is trusted as verified since Google verifies it.
 * Requires GOOGLE_CLIENT_ID to be configured.
 */
export async function loginWithGoogle({ credential }) {
  if (!env.google?.clientId) {
    throw ApiError.badRequest("Google sign-in is not configured on the server");
  }
  const { OAuth2Client } = await import("google-auth-library");
  const client = new OAuth2Client(env.google.clientId);

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: env.google.clientId });
    payload = ticket.getPayload();
  } catch {
    throw ApiError.unauthorized("Could not verify your Google sign-in. Please try again.");
  }

  const email = payload?.email?.toLowerCase();
  if (!email) throw ApiError.badRequest("Google account has no email");

  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });
  if (!user) {
    user = await User.create({
      name: payload.name || "Yatri",
      email,
      googleId: payload.sub,
      avatarUrl: payload.picture || "",
      emailVerified: true,
    });
  } else {
    // Link the Google id + mark email verified on an existing account.
    let changed = false;
    if (!user.googleId) { user.googleId = payload.sub; changed = true; }
    if (!user.emailVerified) { user.emailVerified = true; changed = true; }
    if (changed) await user.save();
  }

  return { user: user.toPublic(), ...issueTokens(user) };
}
