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

/**
 * Issue a refund against a captured payment.
 *
 * `speed: "optimum"` asks Razorpay to use the instant rail when the customer's
 * bank supports it, which is what makes the "refund within 24 hours" promise
 * achievable; it silently falls back to the normal rail otherwise.
 *
 * @param {Object} p
 * @param {string} p.paymentId      — the original razorpay_payment_id
 * @param {number} p.amountInPaise  — integer paise to refund (₹1 = 100)
 * @param {string} p.speed          — "optimum" | "normal"
 * @param {Object} p.notes          — searchable metadata on the refund
 */
export async function createRefund({ paymentId, amountInPaise, speed = "optimum", notes = {} }) {
  const rzp = getClient();
  return rzp.payments.refund(paymentId, {
    amount: amountInPaise,
    speed,
    notes,
  });
}

/**
 * Verify a Razorpay WEBHOOK signature.
 *
 * Unlike checkout verification this hashes the RAW request body, so the route
 * must be mounted with a raw body parser ahead of express.json().
 *
 * @param {Buffer|string} rawBody — untouched request body
 * @param {string} signature      — the x-razorpay-signature header
 */
export function verifyWebhookSignature(rawBody, signature) {
  const secret = env.razorpay.webhookSecret;
  if (!secret || !signature) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  // Constant-time compare — lengths must match or timingSafeEqual throws.
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const isWebhookConfigured = () => Boolean(env.razorpay.webhookSecret);

export const publicKey = () => env.razorpay.keyId;
