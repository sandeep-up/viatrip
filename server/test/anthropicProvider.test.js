import "./helpers/env.js";
import { test } from "node:test";
import assert from "node:assert/strict";

import { createAnthropicProvider } from "../src/services/ai/anthropicProvider.js";

const config = {
  apiKey: "sk-ant-test",
  model: "claude-opus-5-5",
  effort: "low",
  maxTokens: 4000,
  timeoutMs: 5000,
  refusalFallback: true,
};

function fakeFetch(responseBody, status = 200) {
  const seen = [];
  const f = async (url, init) => {
    seen.push({ url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body) });
    return new Response(JSON.stringify(responseBody), { status, headers: { "content-type": "application/json" } });
  };
  f.seen = seen;
  return f;
}

const apiMessage = (content, stop_reason = "end_turn") => ({
  id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5",
  content, stop_reason, stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 5 },
});

test("builds the request: model, effort, strict tools, cached system, JSON schema, fallback", async () => {
  const f = fakeFetch(apiMessage([{ type: "text", text: "{\"reply\":\"hi\"}" }]));
  const provider = createAnthropicProvider(config, { fetch: f });
  const out = await provider.createMessage({
    system: [{ text: "stable", cache: true }, { text: "dynamic" }],
    messages: [{ role: "user", content: "hi" }],
    tools: [{ name: "t", description: "d", input_schema: { type: "object", properties: {}, required: [], additionalProperties: false } }],
    outputSchema: { type: "object", properties: {}, required: [], additionalProperties: false },
  });

  const { url, headers, body } = f.seen[0];
  assert.match(url, /\/v1\/messages/);
  assert.equal(headers.get("authorization"), "Bearer sk-ant-test");
  assert.match(headers.get("anthropic-beta") || "", /server-side-fallback-2026-07-01/);
  assert.equal(body.model, "claude-opus-5-5");
  assert.equal(body.max_tokens, 4000);
  assert.equal(body.output_config.effort, "low");
  assert.equal(body.output_config.format.type, "json_schema");
  assert.equal(body.fallbacks, "default");
  assert.equal(body.tools[0].strict, true);
  assert.deepEqual(body.system[0].cache_control, { type: "ephemeral" });
  assert.equal(body.system[1].cache_control, undefined);
  assert.equal("thinking" in body, false); // thinking left at the model default

  assert.equal(out.stopReason, "end_turn");
  assert.equal(out.text, "{\"reply\":\"hi\"}");
});

test("extracts tool calls and can omit the fallback beta", async () => {
  const f = fakeFetch(apiMessage([{ type: "tool_use", id: "tu_1", name: "list_destinations", input: {} }], "tool_use"));
  const provider = createAnthropicProvider({ ...config, refusalFallback: false }, { fetch: f });
  const out = await provider.createMessage({ system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: [] });
  assert.equal(f.seen[0].body.fallbacks, undefined);
  assert.equal(out.stopReason, "tool_use");
  assert.deepEqual(out.toolCalls, [{ id: "tu_1", name: "list_destinations", input: {} }]);

  const msg = provider.toolResultMessage([{ id: "tu_1", content: "[]", isError: false }], "note");
  assert.equal(msg.content[0].type, "tool_result");
  assert.equal(msg.content[1].text, "note");
});

test("classifies API errors", async () => {
  const provider = createAnthropicProvider(config, {
    fetch: fakeFetch({ type: "error", error: { type: "rate_limit_error", message: "slow down" } }, 429),
  });
  try {
    await provider.createMessage({ system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: [] });
    assert.fail("should throw");
  } catch (err) {
    assert.equal(provider.classifyError(err), "rate_limited");
  }

  const p500 = createAnthropicProvider({ ...config }, {
    fetch: fakeFetch({ type: "error", error: { type: "api_error", message: "x" } }, 500),
  });
  await p500.createMessage({ system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: [] })
    .catch((err) => assert.equal(p500.classifyError(err), "unavailable"));
});
