import { Resend } from "resend";
import env from "../config/env.js";

/**
 * Resend client, lazily created so the app can boot even if the API key
 * isn't configured yet (useful in local dev without email credentials).
 */
let resend = null;

function getResendClient() {
  if (resend) return resend;
  if (!env.resend.apiKey) {
    console.warn("[EMAIL] RESEND_API_KEY not configured — emails will be logged, not sent.");
    return null;
  }
  resend = new Resend(env.resend.apiKey);
  return resend;
}

export async function sendMail({ to, subject, html, text }) {
  const client = getResendClient();
  if (!client) {
    console.log(`[EMAIL] (mock) → ${to} | ${subject}\n${text || html}`);
    return { mocked: true };
  }

  console.log(`[EMAIL] Preparing email`);
  console.log(`[EMAIL] Sending email through Resend`);

  try {
    const { data, error } = await client.emails.send({
      from: env.resend.from,
      to,
      subject,
      html,
      text: text || subject,
    });

    if (error) {
      console.error(`[EMAIL] Resend failed`);
      console.error(`Reason: ${error.message || JSON.stringify(error)}`);
      throw new Error(error.message || JSON.stringify(error));
    }

    console.log(`[EMAIL] Email accepted by Resend`);
    console.log(`[EMAIL] Email ID: ${data.id}`);
    console.log(`[EMAIL] Email sent successfully`);
    return data;
  } catch (err) {
    console.error(`[EMAIL] Resend failed`);
    console.error(`Reason: ${err.message}`);
    throw err;
  }
}

/** Boot-time health check — logs whether the Resend API key is present. */
export async function verifyEmailTransport() {
  if (!env.resend.apiKey) {
    console.warn("[EMAIL] RESEND_API_KEY is not set — email sending is disabled.");
    return;
  }
  console.log(`[EMAIL] Resend client ready — from=${env.resend.from}`);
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
