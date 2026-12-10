import Anthropic from "@anthropic-ai/sdk";

/**
 * Anthropic (Claude) implementation of the AI provider interface.
 *
 * Provider interface (see ./index.js):
 *   createMessage({ system: [{ text, cache? }], messages, tools, outputSchema }) →
 *     { stopReason, content, toolCalls: [{ id, name, input }], text }
 *
 * `content` is the provider's raw assistant content, which the caller appends
 * back verbatim on the next round of a tool loop.
 */
export function createAnthropicProvider(config, { fetch } = {}) {
  const client = new Anthropic({
    apiKey: config.apiKey,
    timeout: config.timeoutMs,
    maxRetries: 1,
    ...(fetch && { fetch }), // test hook
  });

  async function createMessage({ system, messages, tools, outputSchema }) {
    // `system` is provider-neutral: [{ text, cache? }]. The stable prefix is
    // marked cacheable so repeated chats don't re-bill the long instructions.
    const params = {
      model: config.model,
      max_tokens: config.maxTokens,
      system: system.map((s) => ({
        type: "text",
        text: s.text,
        ...(s.cache && { cache_control: { type: "ephemeral" } }),
      })),
      messages,
      tools: tools.map((t) => ({ ...t, strict: true })),
      output_config: {
        effort: config.effort,
        ...(outputSchema && { format: { type: "json_schema", schema: outputSchema } }),
      },
    };

    const response = config.refusalFallback
      ? await client.beta.messages.create({
          ...params,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        })
      : await client.messages.create(params);

    const toolCalls = response.content
      .filter((b) => b.type === "tool_use")
      .map((b) => ({ id: b.id, name: b.name, input: b.input }));

    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");

    return { stopReason: response.stop_reason, content: response.content, toolCalls, text };
  }

  /** Map SDK errors onto a small, provider-neutral vocabulary. */
  function classifyError(err) {
    if (err instanceof Anthropic.APIConnectionTimeoutError) return "timeout";
    if (err instanceof Anthropic.RateLimitError) return "rate_limited";
    if (err instanceof Anthropic.AuthenticationError) return "auth";
    if (err instanceof Anthropic.APIConnectionError) return "unavailable";
    if (err instanceof Anthropic.APIError) return (err.status ?? 500) >= 500 ? "unavailable" : "bad_request";
    return "unknown";
  }

  return {
    name: "anthropic",
    createMessage,
    classifyError,
    assistantMessage: (result) => ({ role: "assistant", content: result.content }),
    toolResultMessage: (results, note) => ({
      role: "user",
      content: [
        ...results.map((r) => ({
          type: "tool_result",
          tool_use_id: r.id,
          content: r.content,
          ...(r.isError && { is_error: true }),
        })),
        ...(note ? [{ type: "text", text: note }] : []),
      ],
    }),
  };
}
