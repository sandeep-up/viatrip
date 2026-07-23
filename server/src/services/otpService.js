import bcrypt from "bcryptjs";
import crypto from "node:crypto";

import Otp from "../models/Otp.js";
import ApiError from "../utils/ApiError.js";
import { sendMail, otpEmailTemplate } from "./emailService.js";

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;

/**
 * Generate + persist a new OTP for a destination, invalidating any prior
 * unexpired code for the same (channel, destination, purpose) tuple.
 */
export async function requestOtp({ channel, destination, purpose, userName }) {
  if (!["email", "phone"].includes(channel)) {
    throw ApiError.badRequest("Invalid channel");
  }
  const code = String(crypto.randomInt(100000, 1000000)); // 6-digit
  const codeHash = await bcrypt.hash(code, 8);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60_000);

  await Otp.deleteMany({ channel, destination, purpose });
  const doc = await Otp.create({ channel, destination, purpose, codeHash, expiresAt });

  if (channel === "email") {
    const { subject, html, text } = otpEmailTemplate({
      name: userName,
      code,
      minutes: OTP_TTL_MINUTES,
    });
    await sendMail({ to: destination, subject, html, text });
  } else {
    // TODO: integrate SMS gateway (Twilio / MSG91). For now we log.
    console.log(`[otp:sms] ${destination} → ${code}`);
  }

  return { id: doc._id, expiresAt };
}

/**
 * Verify an OTP. On success the record is deleted (single-use).
 * On failure attempts are incremented; too many attempts destroy the record.
 */
export async function verifyOtp({ channel, destination, purpose, code }) {
  const doc = await Otp.findOne({ channel, destination, purpose });
  if (!doc) throw ApiError.badRequest("Code expired or not found. Please request a new one.");
  if (doc.attempts >= MAX_ATTEMPTS) {
    await doc.deleteOne();
    throw ApiError.tooMany("Too many attempts. Please request a new code.");
  }

  const ok = await doc.verifyCode(code);
  if (!ok) {
    doc.attempts += 1;
    await doc.save();
    throw ApiError.badRequest("Incorrect code");
  }

  await doc.deleteOne();
  return true;
}
