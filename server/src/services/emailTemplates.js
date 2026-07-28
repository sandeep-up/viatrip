/**
 * Transactional email templates.
 *
 * Kept separate from emailService (which owns transport) so copy can be edited
 * without touching delivery. Every template returns { subject, html, text } —
 * the text part matters: it's the fallback for clients that block HTML, and a
 * plausible plain-text body improves spam scoring.
 *
 * Styling is inline because email clients strip <style> blocks. Colours mirror
 * the site: saffron #C55E0C, ink #26160A, cream #FBF6EC.
 */

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const date = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "—";

/** Shared chrome so every email looks like it came from the same company. */
function shell(bodyHtml) {
  return `
  <div style="font-family:Poppins,Arial,sans-serif;background:#FBF6EC;padding:32px">
    <div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;padding:32px;box-shadow:0 12px 40px -20px rgba(89,42,12,0.3)">
      <h1 style="font-family:'Cinzel',serif;color:#26160A;margin:0 0 4px">ViaTrip</h1>
      <p style="color:#5B3A1F;margin:0 0 24px;font-size:13px">Sacred Journeys, Curated with Devotion</p>
      ${bodyHtml}
      <hr style="border:none;border-top:1px solid #F0E4D0;margin:28px 0 16px" />
      <p style="color:#8A7050;font-size:11px;margin:0">
        Need help? Just reply to this email and a real person will read it.
      </p>
    </div>
  </div>`;
}

/** Key/value rows used in the booking summaries. */
function rows(pairs) {
  return `<table style="width:100%;border-collapse:collapse;margin:16px 0">
    ${pairs
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(
        ([k, v]) => `<tr>
          <td style="padding:6px 0;color:#8A7050;font-size:13px">${k}</td>
          <td style="padding:6px 0;color:#26160A;font-size:13px;font-weight:600;text-align:right">${v}</td>
        </tr>`
      )
      .join("")}
  </table>`;
}

function button(href, label) {
  return `<a href="${href}" style="display:inline-block;background:#C55E0C;color:#fff;text-decoration:none;padding:12px 28px;border-radius:999px;font-weight:600;font-size:14px">${label}</a>`;
}

/** What was booked, in one line — a tour title or a hotel name. */
function subjectLine(booking) {
  return booking.kind === "hotel"
    ? booking.hotel?.name || "your stay"
    : booking.package?.title || "your yatra";
}

export function bookingConfirmedTemplate({ booking, clientUrl }) {
  const isStay = booking.kind === "hotel";
  const what = subjectLine(booking);

  const detailRows = isStay
    ? [
        ["Hotel", booking.hotel?.name],
        ["Check-in", date(booking.stay?.checkIn)],
        ["Check-out", date(booking.stay?.checkOut)],
        ["Rooms", `${booking.stay?.rooms} × ${booking.stay?.roomName || "room"}`],
        ["Guests", booking.stay?.guests],
      ]
    : [
        ["Package", booking.package?.title],
        ["Travel date", date(booking.travelDate)],
        ["Travellers", booking.priceSnapshot?.passengers],
      ];

  return {
    subject: `Booking confirmed · ${booking.reference} — ${what}`,
    html: shell(`
      <p style="color:#26160A;font-size:16px;margin:0 0 4px"><strong>Namaste ${booking.contact?.name || "Yatri"},</strong></p>
      <p style="color:#5B3A1F;margin:0 0 20px">Your booking is confirmed. Here are the details:</p>
      <div style="background:#FFF6EC;border-radius:12px;padding:4px 20px">
        ${rows([
          ["Reference", `<span style="font-family:monospace">${booking.reference}</span>`],
          ...detailRows,
          ["Amount paid", money(booking.priceSnapshot?.total)],
        ])}
      </div>
      <p style="color:#5B3A1F;margin:20px 0">
        ${isStay
          ? "Show this reference at the hotel reception when you arrive."
          : "Our yatra manager will reach out on WhatsApp within 24 hours with your pickup details."}
      </p>
      <p style="margin:24px 0 0">${button(`${clientUrl}/booking/${booking._id}/voucher`, "View your voucher")}</p>
    `),
    text: `Namaste ${booking.contact?.name || "Yatri"},

Your booking is confirmed.

Reference: ${booking.reference}
${isStay
  ? `Hotel: ${booking.hotel?.name}\nCheck-in: ${date(booking.stay?.checkIn)}\nCheck-out: ${date(booking.stay?.checkOut)}\nRooms: ${booking.stay?.rooms}\nGuests: ${booking.stay?.guests}`
  : `Package: ${booking.package?.title}\nTravel date: ${date(booking.travelDate)}\nTravellers: ${booking.priceSnapshot?.passengers}`}
Amount paid: ${money(booking.priceSnapshot?.total)}

View your voucher: ${clientUrl}/booking/${booking._id}/voucher`,
  };
}

export function bookingCancelledTemplate({ booking, refund, clientUrl }) {
  const refundable = refund && refund.amountRefundable > 0;

  return {
    subject: `Booking cancelled · ${booking.reference}`,
    html: shell(`
      <p style="color:#26160A;font-size:16px;margin:0 0 4px"><strong>Namaste ${booking.contact?.name || "Yatri"},</strong></p>
      <p style="color:#5B3A1F;margin:0 0 20px">
        Your booking <strong>${booking.reference}</strong> for ${subjectLine(booking)} has been cancelled.
      </p>
      ${
        refund
          ? `<div style="background:#FFF6EC;border-radius:12px;padding:4px 20px">
              ${rows([
                ["Amount paid", money(refund.amountPaid)],
                ["Policy deduction", `− ${money(refund.deduction)}`],
                ["Refund to you", `<span style="color:#0F7B4F">${money(refund.amountRefundable)}</span>`],
              ])}
            </div>
            <p style="color:#8A7050;font-size:12px;margin:12px 0 0">${refund.policyLabel || ""}</p>
            ${
              refundable
                ? `<p style="color:#5B3A1F;margin:20px 0">Your refund is on its way and typically reaches your account within 5–7 working days, depending on your bank.</p>`
                : `<p style="color:#5B3A1F;margin:20px 0">Under the cancellation policy above, this booking is non-refundable.</p>`
            }`
          : `<p style="color:#5B3A1F;margin:0 0 20px">No payment had been taken, so there is nothing to refund.</p>`
      }
      <p style="margin:24px 0 0">${button(`${clientUrl}/packages`, "Plan another journey")}</p>
    `),
    text: `Namaste ${booking.contact?.name || "Yatri"},

Your booking ${booking.reference} for ${subjectLine(booking)} has been cancelled.
${
  refund
    ? `\nAmount paid: ${money(refund.amountPaid)}\nPolicy deduction: -${money(refund.deduction)}\nRefund to you: ${money(refund.amountRefundable)}\n${refund.policyLabel || ""}\n${refundable ? "\nYour refund typically reaches your account within 5-7 working days." : "\nThis booking is non-refundable under the policy above."}`
    : "\nNo payment had been taken, so there is nothing to refund."
}`,
  };
}

export function refundProcessedTemplate({ booking, refund, clientUrl }) {
  return {
    subject: `Refund sent · ${money(refund.amountRefundable)} for ${booking.reference}`,
    html: shell(`
      <p style="color:#26160A;font-size:16px;margin:0 0 4px"><strong>Namaste ${booking.contact?.name || "Yatri"},</strong></p>
      <p style="color:#5B3A1F;margin:0 0 20px">
        We've sent your refund of <strong style="color:#0F7B4F">${money(refund.amountRefundable)}</strong>
        for booking <strong>${booking.reference}</strong>.
      </p>
      <div style="background:#FFF6EC;border-radius:12px;padding:4px 20px">
        ${rows([
          ["Refund amount", money(refund.amountRefundable)],
          ["Reference", `<span style="font-family:monospace">${booking.reference}</span>`],
          ["Sent on", date(refund.processedAt || new Date())],
        ])}
      </div>
      <p style="color:#5B3A1F;margin:20px 0">
        It goes back to the card or account you paid from. Most banks post it within 5–7 working days.
      </p>
      <p style="margin:24px 0 0">${button(`${clientUrl}/dashboard`, "View in your dashboard")}</p>
    `),
    text: `Namaste ${booking.contact?.name || "Yatri"},

We've sent your refund of ${money(refund.amountRefundable)} for booking ${booking.reference}.

It returns to the card or account you paid from, usually within 5-7 working days.

${clientUrl}/dashboard`,
  };
}

export function reviewRequestTemplate({ booking, clientUrl }) {
  const what = subjectLine(booking);

  return {
    subject: `How was ${what}?`,
    html: shell(`
      <p style="color:#26160A;font-size:16px;margin:0 0 4px"><strong>Namaste ${booking.contact?.name || "Yatri"},</strong></p>
      <p style="color:#5B3A1F;margin:0 0 20px">
        We hope ${what} was everything you'd hoped for. Would you take a minute to tell other
        pilgrims about it? Your words help someone else choose their first yatra.
      </p>
      <p style="margin:24px 0 0">${button(`${clientUrl}/dashboard`, "Write a review")}</p>
      <p style="color:#8A7050;font-size:12px;margin:16px 0 0">
        Reviews are read by our team before they go live.
      </p>
    `),
    text: `Namaste ${booking.contact?.name || "Yatri"},

We hope ${what} was everything you'd hoped for. Would you take a minute to review it?

${clientUrl}/dashboard`,
  };
}
