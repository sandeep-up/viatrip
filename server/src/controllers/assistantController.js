import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";
import env from "../config/env.js";
import { isAiConfigured } from "../services/ai/index.js";
import * as assistant from "../services/assistant/assistantService.js";
import { normalizeMessages, MAX_MESSAGE_CHARS } from "../validators/assistantValidators.js";

export const isAssistantAvailable = () => env.assistant.enabled && isAiConfigured();

/** Public: lets the widget decide whether to show itself. Reveals no config. */
export const status = (_req, res) => {
  res.json(ok({ enabled: isAssistantAvailable(), maxMessageChars: MAX_MESSAGE_CHARS }));
};

export const chat = asyncHandler(async (req, res) => {
  if (!isAssistantAvailable()) {
    throw new ApiError(503, "The trip planner is not available right now.");
  }

  const messages = normalizeMessages(req.body.messages);
  if (!messages) {
    throw ApiError.badRequest(
      `Please send a message of up to ${MAX_MESSAGE_CHARS} characters.`
    );
  }

  const result = await assistant.chat({ messages, page: req.body.page });
  res.json(ok(result));
});
