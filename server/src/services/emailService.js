import nodemailer from "nodemailer";
import dns from "node:dns/promises";
import env from "../config/env.js";

/**
 * Nodemailer transport, lazily created so the app can boot even if SMTP
 * isn't configured yet (useful in local dev).
 *
 * BULLETPROOF IPv4: we resolve the SMTP host's A record ourselves and connect
 * to the literal IPv4 address, with `tls.servername` set to the real hostname
 * so the certificate still validates. This sidesteps hosts (e.g. Render) whose
 * outbound IPv6 route to Gmail is broken (ENETUNREACH on the ::-address).
 */
let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;
  if (!env.smtp.host || !env.smtp.user) {
    console.warn("[email] SMTP not configured (missing SMTP_HOST/SMTP_USER) — emails will be logged, not sent.");
    return null;
  }

  let host = env.smtp.host;
  try {
    const { address } = await dns.lookup(env.smtp.host, { family: 4 });
    console.log(`[email] resolved ${env.smtp.host} → IPv4 ${address}`);
    host = address;
  } catch (err) {
    console.warn(`[email] IPv4 DNS lookup failed for ${env.smtp.host} (${err.message}) — using hostname as-is`);
  }

  const secure = env.smtp.port === 465;
  transporter = nodemailer.createTransport({
    host,                                   // IPv4 literal (or hostname fallback)
    port: env.smtp.port,
    secure,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
    tls: { servername: env.smtp.host },     // validate cert against the real host
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
  });

  console.log(`[email] transport ready → ${env.smtp.host}:${env.smtp.port} (secure=${secure}, user=${env.smtp.user})`);
  return transporter;
}

export async function sendMail({ to, subject, html, text }) {
  const t = await getTransporter();
  if (!t) {
    console.log(`[email:mock] → ${to} | ${subject}\n${text || html}`);
    return { mocked: true };
  }
  console.log(`[email] sending → ${to} | "${subject}"`);
  try {
    const info = await t.sendMail({ from: env.smtp.from, to, subject, html, text: text || subject });
    console.log(`[email] ✅ sent → ${to} | messageId=${info.messageId} | response=${info.response}`);
    return info;
  } catch (err) {
    console.error(`[email] ❌ FAILED → ${to} | ${err.code || ""} ${err.message}`);
    throw err;
  }
}

/** Boot-time health check — logs whether SMTP can actually connect + auth. */
export async function verifyEmailTransport() {
  const t = await getTransporter();
  if (!t) return;
  try {
    await t.verify();
    console.log("[email] ✅ SMTP connection verified — ready to send OTP emails");
  } catch (err) {
    console.error(`[email] ❌ SMTP verify FAILED at startup: ${err.code || ""} ${err.message}`);
  }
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
