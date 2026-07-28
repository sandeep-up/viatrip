/**
 * Voucher service — assembles the printable travel voucher payload for a
 * booking and generates a scannable QR code.
 *
 * The QR encodes a verification string (reference + a short signature) so a
 * guide/desk can confirm authenticity offline. `qrcode` is loaded dynamically
 * and failures degrade gracefully to a null image — the voucher still renders.
 */
import crypto from "node:crypto";
import env from "../config/env.js";

/** Deterministic short signature over the booking reference. */
export function voucherSignature(reference) {
  const secret = env.jwt?.accessSecret || "viatrip-voucher";
  return crypto
    .createHmac("sha256", secret)
    .update(`voucher:${reference}`)
    .digest("hex")
    .slice(0, 12)
    .toUpperCase();
}

/** Build the string embedded in the QR code. */
export function voucherToken(reference) {
  return `VIATRIP|${reference}|${voucherSignature(reference)}`;
}

/**
 * Render a QR code for a booking reference as a PNG data URL.
 * Returns null if the qrcode module isn't installed (run `npm install`).
 */
export async function qrDataUrl(reference) {
  try {
    const { default: QRCode } = await import("qrcode");
    return await QRCode.toDataURL(voucherToken(reference), {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 220,
    });
  } catch {
    return null;
  }
}

/**
 * Shape a fully-populated booking document into a voucher payload the client
 * renders and prints. Expects `booking` populated with package + pickupPoint.
 */
export async function buildVoucher(booking) {
  const b = booking.toObject ? booking.toObject() : booking;
  const qr = await qrDataUrl(b.reference);

  return {
    reference: b.reference,
    status: b.status,
    kind: b.kind || "package",
    issuedAt: b.createdAt,
    verifyToken: voucherToken(b.reference),
    qr,
    package: b.package
      ? { title: b.package.title, slug: b.package.slug, duration: b.package.duration }
      : null,
    // Hotel stays render an address and a check-in/out window instead of a
    // pickup point and itinerary.
    hotel: b.hotel
      ? {
          name: b.hotel.name,
          slug: b.hotel.slug,
          city: b.hotel.city,
          address: b.hotel.address,
          checkInTime: b.hotel.checkInTime,
          checkOutTime: b.hotel.checkOutTime,
        }
      : null,
    stay: b.kind === "hotel" ? b.stay : null,
    travelDate: b.travelDate,
    pickupPoint: b.pickupPoint
      ? {
          name: b.pickupPoint.name,
          city: b.pickupPoint.city,
          address: b.pickupPoint.address,
          reportingTime: b.pickupPoint.reportingTime,
          mapUrl: b.pickupPoint.mapUrl,
        }
      : null,
    passengers: b.passengers,
    roomPreference: b.roomPreference,
    mealPreference: b.mealPreference,
    contact: b.contact,
    emergencyContact: b.emergencyContact,
    price: b.priceSnapshot,
    coupon: b.coupon?.code || null,
  };
}
