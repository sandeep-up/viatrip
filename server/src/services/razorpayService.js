import Razorpay from "razorpay";
import crypto from "node:crypto";

import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

let client = null;
function getClient() {
  if (client) return client;
  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    throw ApiError.internal("Razorpay is not configured on the server");
  }
  client = new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
  return client;
}

/**
 * Create a Razorpay order. Amount MUST be an integer in paise (₹1 = 100).
 */
export async function createOrder({ amountInPaise, currency = "INR", receipt, notes }) {
  const rzp = getClient();
  return rzp.orders.create({
    amount: amountInPaise,
    currency,
    receipt,
    notes,
  });
}

/**
 * Verify a Razorpay payment signature. The client sends
 * { razorpay_order_id, razorpay_payment_id, razorpay_signature } after
 * checkout — this function returns true iff the signature is authentic.
 */
export function verifySignature({ orderId, paymentId, signature }) {
  if (!env.razorpay.keySecret) return false;
  const expected = crypto
    .createHmac("sha256", env.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return expected === signature;
}

export const publicKey = () => env.razorpay.keyId;
