import env from "../../config/env.js";
import { createAnthropicProvider } from "./anthropicProvider.js";
import { createGeminiProvider } from "./geminiProvider.js";

/**
 * AI provider factory. Everything outside this folder talks to the provider
 * interface only, so adding another vendor means one new adapter file and a
 * case below — no changes to the assistant service.
 */
const factories = {
  gemini: () => createGeminiProvider(env.ai),
  anthropic: () => createAnthropicProvider(env.ai),
};

let provider = null;
let override = null;

export function isAiConfigured() {
  if (override) return true;
  return Boolean(factories[env.ai.provider]) && Boolean(env.ai.apiKey);
}

export function getAiProvider() {
  if (override) return override;
  if (!isAiConfigured()) return null;
  if (!provider) provider = factories[env.ai.provider]();
  return provider;
}

/** Test hook: inject a fake provider (pass null to reset). */
export function setAiProviderForTesting(fake) {
  override = fake;
}
