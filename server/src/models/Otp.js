import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/**
 * One-time password entry. TTL index removes expired entries automatically.
 * The `code` is stored hashed so a DB leak doesn't expose active OTPs.
 */
const otpSchema = new mongoose.Schema(
  {
    channel: { type: String, enum: ["email", "phone"], required: true },
    destination: { type: String, required: true, index: true },
    purpose: {
      type: String,
      enum: ["login", "verify", "reset"],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

otpSchema.methods.verifyCode = function verifyCode(code) {
  return bcrypt.compare(String(code), this.codeHash);
};

const Otp = mongoose.model("Otp", otpSchema);
export default Otp;
