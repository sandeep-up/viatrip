import Joi from "joi";

export const MAX_MESSAGES = 12;
export const MAX_MESSAGE_CHARS = 1000;

const slug = Joi.string().lowercase().pattern(/^[a-z0-9][a-z0-9-]{0,99}$/);

/**
 * Chat request. The client sends the recent conversation (nothing is stored
 * server-side). Roles are limited to user/assistant — a caller cannot inject
 * "system" turns — and the conversation must end with the user's message.
 */
export const chatSchema = Joi.object({
  messages: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid("user", "assistant").required(),
        content: Joi.string().trim().min(1).max(4000).required(),
      })
    )
    .min(1)
    .max(MAX_MESSAGES)
    .required(),
  page: Joi.object({
    type: Joi.string().valid("package", "destination", "hotel").required(),
    slug: slug.required(),
  }).optional(),
});

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Post-validation normalisation: strip control characters, enforce the
 * per-message length on user turns (assistant turns are our own earlier
 * replies, so they get a looser cap), make sure the conversation starts and
 * ends with a user turn.
 */
export function normalizeMessages(messages) {
  const cleaned = messages
    .map((m) => ({
      role: m.role,
      content: m.content.replace(CONTROL_CHARS, "").trim(),
    }))
    .filter((m) => m.content.length > 0);

  while (cleaned.length && cleaned[0].role !== "user") cleaned.shift();
  if (!cleaned.length || cleaned[cleaned.length - 1].role !== "user") return null;

  const tooLong = cleaned.some((m) => m.role === "user" && m.content.length > MAX_MESSAGE_CHARS);
  if (tooLong) return null;

  return cleaned;
}
