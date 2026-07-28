/**
 * Notification dispatch — one call writes the in-app record and sends the
 * matching email.
 *
 * Design rule: **notifying must never break the thing being notified about.**
 * A booking that was paid for is paid for whether or not the email went out, so
 * every failure here is logged and swallowed. Callers do not need try/catch.
 */
import Notification from "../models/Notification.js";
import env from "../config/env.js";
import { sendMail } from "./emailService.js";
import {
  bookingConfirmedTemplate,
  bookingCancelledTemplate,
  refundProcessedTemplate,
  reviewRequestTemplate,
} from "./emailTemplates.js";

/** The customer-facing origin, used to build absolute links in emails. */
function clientOrigin() {
  return (env.clientUrl || "").split(",")[0].trim().replace(/\/+$/, "");
}

/**
 * Create an in-app notification and optionally send an email.
 * Never throws.
 *
 * @param {Object} p
 * @param {Object} p.user      — recipient ({ _id, email }) or an id
 * @param {string} p.type      — dot-namespaced event, e.g. "booking.confirmed"
 * @param {string} p.title
 * @param {string} p.body
 * @param {string} p.link      — client route this points at
 * @param {string} p.bookingId
 * @param {Object} p.email     — { to, subject, html, text }; omit to skip email
 */
export async function notify({ user, type, title, body = "", link = "", bookingId = null, email = null }) {
  const userId = user?._id || user;

  // In-app first: it's local, fast, and the durable record.
  if (userId) {
    try {
      await Notification.create({
        user: userId,
        type,
        title,
        body,
        link,
        booking: bookingId,
      });
    } catch (err) {
      console.error(`[notify] in-app write failed (${type}):`, err.message);
    }
  }

  if (email?.to) {
    try {
      await sendMail(email);
    } catch (err) {
      // sendMail already logs the provider error; this records which event lost
      // its email so it can be resent manually.
      console.error(`[notify] email failed (${type} → ${email.to}):`, err.message);
    }
  }
}

/* ------------------------------------------------------------------ *
 * Event helpers. Each takes a POPULATED booking (package or hotel, so
 * the templates can name what was booked) and handles its own copy.
 * ------------------------------------------------------------------ */

export async function notifyBookingConfirmed(booking) {
  if (!booking) return;
  const clientUrl = clientOrigin();
  const what =
    booking.kind === "hotel"
      ? booking.hotel?.name || "your stay"
      : booking.package?.title || "your yatra";

  await notify({
    user: booking.user,
    type: "booking.confirmed",
    title: "Booking confirmed",
    body: `${booking.reference} · ${what}`,
    link: `/booking/${booking._id}/voucher`,
    bookingId: booking._id,
    email: booking.contact?.email
      ? { to: booking.contact.email, ...bookingConfirmedTemplate({ booking, clientUrl }) }
      : null,
  });
}

export async function notifyBookingCancelled(booking, refund = null) {
  if (!booking) return;
  const clientUrl = clientOrigin();

  await notify({
    user: booking.user,
    type: "booking.cancelled",
    title: "Booking cancelled",
    body:
      refund && refund.amountRefundable > 0
        ? `${booking.reference} · refund of ₹${refund.amountRefundable.toLocaleString("en-IN")} on its way`
        : `${booking.reference} · cancelled`,
    link: "/dashboard",
    bookingId: booking._id,
    email: booking.contact?.email
      ? { to: booking.contact.email, ...bookingCancelledTemplate({ booking, refund, clientUrl }) }
      : null,
  });
}

export async function notifyRefundProcessed(booking, refund) {
  if (!booking || !refund) return;
  const clientUrl = clientOrigin();

  await notify({
    user: booking.user,
    type: "refund.processed",
    title: "Refund sent",
    body: `₹${refund.amountRefundable.toLocaleString("en-IN")} for ${booking.reference}`,
    link: "/dashboard",
    bookingId: booking._id,
    email: booking.contact?.email
      ? { to: booking.contact.email, ...refundProcessedTemplate({ booking, refund, clientUrl }) }
      : null,
  });
}

export async function notifyReviewRequest(booking) {
  if (!booking) return;
  const clientUrl = clientOrigin();
  const what =
    booking.kind === "hotel"
      ? booking.hotel?.name || "your stay"
      : booking.package?.title || "your yatra";

  await notify({
    user: booking.user,
    type: "review.requested",
    title: "How was your journey?",
    body: `Share your experience of ${what}`,
    link: "/dashboard",
    bookingId: booking._id,
    email: booking.contact?.email
      ? { to: booking.contact.email, ...reviewRequestTemplate({ booking, clientUrl }) }
      : null,
  });
}
