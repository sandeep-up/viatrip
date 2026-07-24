import { Router } from "express";
import rateLimit from "express-rate-limit";

import * as auth from "../controllers/authController.js";
import { authRequired } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  registerSchema,
  loginSchema,
  beginOtpSchema,
  verifyOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  googleSchema,
} from "../validators/authValidators.js";

const router = Router();

// Tight rate limit on auth endpoints to slow credential-stuffing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register",  authLimiter, validate(registerSchema),  auth.register);
router.post("/login",     authLimiter, validate(loginSchema),     auth.login);
router.post("/otp/begin", authLimiter, validate(beginOtpSchema),  auth.beginOtp);
router.post("/otp/verify",authLimiter, validate(verifyOtpSchema), auth.verifyOtp);

// Password reset via email OTP
router.post("/forgot-password", authLimiter, validate(forgotPasswordSchema), auth.forgotPassword);
router.post("/reset-password",  authLimiter, validate(resetPasswordSchema),  auth.resetPassword);

// Google sign-in
router.get("/google/config", auth.googleConfig);
router.post("/google",       authLimiter, validate(googleSchema), auth.googleLogin);

router.post("/refresh", auth.refresh);
router.post("/logout",  authRequired, auth.logout);
router.get("/me",       authRequired, auth.me);

// Email / phone verification for the logged-in user
router.post("/verify/send",    authRequired, auth.sendVerification);
router.post("/verify/confirm", authRequired, auth.confirmVerification);

export default router;
