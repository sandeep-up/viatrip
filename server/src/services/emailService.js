import nodemailer from "nodemailer";
import env from "../config/env.js";

/**
 * Nodemailer transport, lazily created so the app can boot even if SMTP
 * isn't configured yet (useful in local dev).
 */
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user) {
    console.warn("[email] SMTP not configured — emails will be logged, not sent.");
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
    // Force IPv4: some hosts (e.g. Render) have a broken outbound IPv6 route
    // to Gmail's SMTP servers, causing ENETUNREACH/ETIMEDOUT on connect.
    family: 4,
    connectionTimeout: 15_000,
  });
  return transporter;
}

export async function sendMail({ to, subject, html, text }) {
  const t = getTransporter();
  if (!t) {
    console.log(`[email:mock] → ${to} | ${subject}\n${text || html}`);
    return { mocked: true };
  }
  return t.sendMail({
    from: env.smtp.from,
    to,
    subject,
    html,
    text: text || subject,
  });
}

export function otpEmailTemplate({ name, code, minutes }) {
  return {
    subject: `Your ViaTrip verification code: ${code}`,
    html: `
      <div style="font-family:Poppins,Arial,sans-serif;background:#FBF6EC;padding:32px">
        <div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;padding:32px;box-shadow:0 12px 40px -20px rgba(89,42,12,0.3)">
          <h1 style="font-family:'Cinzel',serif;color:#26160A;margin:0 0 8px">ViaTrip</h1>
          <p style="color:#5B3A1F;margin:0 0 24px">Sacred Journeys, Curated with Devotion</p>
          <p>Namaste ${name || "Yatri"},</p>
          <p>Your verification code is:</p>
          <div style="font-size:36px;letter-spacing:8px;font-weight:700;color:#C55E0C;background:#FFF6EC;padding:20px;text-align:center;border-radius:12px;margin:16px 0">${code}</div>
          <p style="color:#5B3A1F">This code expires in ${minutes} minutes. If you did not request it, you can safely ignore this email.</p>
        </div>
      </div>
    `,
    text: `Your ViaTrip verification code is ${code}. It expires in ${minutes} minutes.`,
  };
}
