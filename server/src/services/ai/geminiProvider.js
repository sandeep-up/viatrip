/**
 * Google Gemini implementation of the AI provider interface (REST, no SDK —
 * works on any Node version with global fetch).
 *
 * Provider interface (see ./index.js):
 *   createMessage({ system: [{ text, cache? }], messages, tools, outputSchema }) →
 *     { stopReason, content, toolCalls: [{ id, name, input }], text }
 *
 * Endpoint: POST {baseUrl}/v1beta/models/{model}:generateContent
 * Auth:     x-goog-api-key header (never in the URL, so it can't end up in logs)
 *
 * Gemini's free tier (Google AI Studio key) is enough for this assistant.
 * Note: on the free tier Google may use prompts to improve its products —
 * the assistant never sends personal data, only trip questions and catalogue
 * text, but mention it in the privacy policy if relevant.
 */

const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com";

export class GeminiError extends Error {
  constructor(message, { status, kind }) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
    this.kind = kind;
  }
}

/**
 * Convert our tool schemas (written for strict JSON Schema) into the plain
 * subset Gemini accepts reliably: nullable `anyOf: [X, {type:null}]` becomes
 * an optional X, and `additionalProperties` is dropped.
 */
export function toGeminiSchema(schema) {
  if (!schema || typeof schema !== "object") return schema;
  if (Array.isArray(schema.anyOf)) {
    const nonNull = schema.anyOf.filter((s) => s?.type !== "null");
    return toGeminiSchema(nonNull[0] || { type: "string" });
  }
  const out = {};
  for (const [k, v] of Object.entries(schema)) {
    if (k === "additionalProperties") continue;
    if (k === "properties") {
      out.properties = Object.fromEntries(Object.entries(v).map(([p, s]) => [p, toGeminiSchema(s)]));
    } else if (k === "items") {
      out.items = toGeminiSchema(v);
    } else {
      out[k] = v;
    }
  }
  // Only properties that are not nullable stay required.
  if (Array.isArray(schema.required) && schema.properties) {
    out.required = schema.required.filter((p) => !Array.isArray(schema.properties[p]?.anyOf));
    if (!out.required.length) delete out.required;
  }
  return out;
}

function toFunctionDeclaration(tool) {
  const hasParams = tool.input_schema && Object.keys(tool.input_schema.properties || {}).length > 0;
  return {
    name: tool.name,
    description: tool.description,
    ...(hasParams && { parametersJsonSchema: toGeminiSchema(tool.input_schema) }),
  };
}

/** Our neutral history → Gemini contents. Native Gemini turns pass through. */
function toContents(messages) {
  return messages.map((m) => {
    if (Array.isArray(m.parts)) return m; // already a Gemini Content (tool rounds)
    return {
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: typeof m.content === "string" ? m.content : JSON.stringify(m.content) }],
    };
  });
}

const BLOCKED = new Set(["SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "IMAGE_SAFETY"]);

export function createGeminiProvider(config, { fetch: fetchImpl = globalThis.fetch } = {}) {
  const baseUrl = (config.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  let callSeq = 0;

  async function createMessage({ system, messages, tools, outputSchema }) {
    // Gemini can't combine function calling with a forced JSON response format
    // on every model, so the answer format is enforced through instructions
    // here and validated server-side by the assistant service.
    const systemText = [
      ...system.map((s) => s.text),
      ...(outputSchema
        ? [
            "When you give your final answer (not a function call), respond with ONLY a single JSON object " +
              "— no code fences, no text before or after — matching this JSON schema:\n" +
              JSON.stringify(outputSchema),
          ]
        : []),
    ].join("\n\n");

    const body = {
      systemInstruction: { parts: [{ text: systemText }] },
      contents: toContents(messages),
      ...(tools.length && {
        tools: [{ functionDeclarations: tools.map(toFunctionDeclaration) }],
        toolConfig: { functionCallingConfig: { mode: "AUTO" } },
      }),
      generationConfig: {
        maxOutputTokens: config.maxTokens,
        temperature: 0.4,
      },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    let res;
    try {
      res = await fetchImpl(
        `${baseUrl}/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": config.apiKey },
          body: JSON.stringify(body),
          signal: controller.signal,
        }
      );
    } catch (err) {
      if (err?.name === "AbortError") throw new GeminiError("Gemini request timed out", { kind: "timeout" });
      throw new GeminiError(`Gemini connection failed: ${err?.message}`, { kind: "unavailable" });
    } finally {
      clearTimeout(timer);
    }

    let data = null;
    try {
      data = await res.json();
    } catch {
      /* handled below */
    }

    if (!res.ok) {
      const status = res.status;
      const kind =
        status === 429 ? "rate_limited"
        : status === 401 || status === 403 ? "auth"
        : status >= 500 ? "unavailable"
        : "bad_request";
      throw new GeminiError(`Gemini API ${status}: ${data?.error?.message || "error"}`, { status, kind });
    }

    if (data?.promptFeedback?.blockReason) {
      return { stopReason: "refusal", content: { role: "model", parts: [] }, toolCalls: [], text: "" };
    }

    const candidate = data?.candidates?.[0];
    const content = candidate?.content?.parts ? candidate.content : { role: "model", parts: [] };
    const parts = content.parts || [];

    const toolCalls = parts
      .filter((p) => p.functionCall)
      .map((p) => ({
        id: p.functionCall.id || `gc_${++callSeq}`,
        name: p.functionCall.name,
        input: p.functionCall.args || {},
        // Remember Gemini's own id (if any) for the response.
        nativeId: p.functionCall.id,
      }));

    const text = parts
      .filter((p) => typeof p.text === "string" && !p.thought)
      .map((p) => p.text)
      .join("");

    const finish = candidate?.finishReason;
    const stopReason = toolCalls.length
      ? "tool_use"
      : BLOCKED.has(finish) ? "refusal"
      : finish === "MAX_TOKENS" ? "max_tokens"
      : "end_turn";

    // `content` is echoed back verbatim on the next round — it carries any
    // thought signatures Gemini requires for multi-step function calling.
    return { stopReason, content: { role: "model", parts }, toolCalls, text };
  }

  return {
    name: "gemini",
    createMessage,
    classifyError: (err) => (err instanceof GeminiError ? err.kind : "unknown"),
    assistantMessage: (result) => result.content,
    toolResultMessage: (results, note) => ({
      role: "user",
      parts: [
        ...results.map((r) => {
          let parsed;
          try {
            parsed = JSON.parse(r.content);
          } catch {
            parsed = r.content;
          }
          return {
            functionResponse: {
              name: r.name,
              ...(r.nativeId && { id: r.nativeId }),
              response: r.isError ? { error: parsed } : { result: parsed },
            },
          };
        }),
        ...(note ? [{ text: note }] : []),
      ],
    }),
  };
}
