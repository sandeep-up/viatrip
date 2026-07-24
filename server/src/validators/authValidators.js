import Joi from "joi";

const email = Joi.string().email().lowercase().trim();
const phone = Joi.string().pattern(/^\+?[0-9]{8,15}$/).message("Invalid phone number");

export const registerSchema = Joi.object({
  name: Joi.string().min(2).max(80).required(),
  email: email.required(),
  password: Joi.string().min(8).max(128).required(),
  phone: phone.optional(),
});

export const loginSchema = Joi.object({
  email: email.required(),
  password: Joi.string().required(),
});

export const beginOtpSchema = Joi.object({
  channel: Joi.string().valid("email", "phone").required(),
  destination: Joi.string().required(),
});

export const verifyOtpSchema = Joi.object({
  channel: Joi.string().valid("email", "phone").required(),
  destination: Joi.string().required(),
  code: Joi.string().length(6).pattern(/^\d+$/).required(),
  name: Joi.string().min(2).max(80).optional(),
  phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).allow("").optional(),
});

// --- Password reset (via email OTP) ---
export const forgotPasswordSchema = Joi.object({
  email: email.required(),
});

export const resetPasswordSchema = Joi.object({
  email: email.required(),
  code: Joi.string().length(6).pattern(/^\d+$/).required(),
  password: Joi.string().min(8).max(128).required(),
});

// --- Google sign-in ---
export const googleSchema = Joi.object({
  credential: Joi.string().required(), // Google ID token (JWT)
});
