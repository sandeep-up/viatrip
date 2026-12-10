import "./helpers/env.js";
import { test } from "node:test";
import assert from "node:assert/strict";

import { createGeminiProvider, toGeminiSchema } from "../src/services/ai/geminiProvider.js";
import { toolDefinitions } from "../src/services/assistant/tools.js";
import { OUTPUT_SCHEMA } from "../src/services/assistant/systemPrompt.js";
import { chat } from "../src/services/assistant/assistantService.js";
import { setAiProviderForTesting } from "../src/services/ai/index.js";
import { installMockModels } from "./helpers/mockModels.js";

const config = { apiKey: "AIza-test", model: "gemini-3.8-flash", maxTokens: 4000, timeoutMs: 2000 };

function fakeFetch(responses) {
  const seen = [];
  let i = 0;
  const f = async (url, init) => {
    seen.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const r = responses[Math.min(i++, responses.length - 1)];
    if (r instanceof Error) throw r;
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  };
  f.seen = seen;
  return f;
}

const candidate = (parts, finishReason = "STOP") => ({ body: { candidates: [{ content: { role: "model", parts }, finishReason }] } });

test("toGeminiSchema turns nullable anyOf into optional fields and drops additionalProperties", () => {
  const s = toGeminiSchema(toolDefinitions.find((t) => t.name === "search_packages").input_schema);
  assert.equal(s.additionalProperties, undefined);
  assert.deepEqual(s.properties.destinations, { type: "array", items: { type: "string" } });
  assert.deepEqual(s.properties.minNights, { type: "integer" });
  assert.equal(s.required, undefined);
  const d = toGeminiSchema(toolDefinitions.find((t) => t.name === "get_package_details").input_schema);
  assert.deepEqual(d.required, ["slug"]);
  assert.ok(!JSON.stringify(s).includes("null"));
});

test("builds the REST request: endpoint, header auth, system, tools, JSON instructions", async () => {
  const f = fakeFetch([candidate([{ text: '{"reply":"hi"}' }])]);
  const p = createGeminiProvider(config, { fetch: f });
  const out = await p.createMessage({
    system: [{ text: "stable", cache: true }, { text: "dynamic" }],
    messages: [{ role: "user", content: "hi" }, { role: "assistant", content: "hello" }, { role: "user", content: "4 days" }],
    tools: toolDefinitions,
    outputSchema: OUTPUT_SCHEMA,
  });
  const { url, headers, body } = f.seen[0];
  assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
  assert.equal(headers["x-goog-api-key"], "AIza-test");
  assert.ok(!url.includes("AIza"), "key never in the URL");
  assert.match(body.systemInstruction.parts[0].text, /stable[\s\S]*dynamic[\s\S]*ONLY a single JSON object/);
  assert.deepEqual(body.contents.map((c) => c.role), ["user", "model", "user"]);
  assert.equal(body.contents[2].parts[0].text, "4 days");
  const decls = body.tools[0].functionDeclarations;
  assert.equal(decls.length, toolDefinitions.length);
  assert.equal(decls.find((d) => d.name === "list_destinations").parametersJsonSchema, undefined);
  assert.ok(decls.find((d) => d.name === "search_packages").parametersJsonSchema);
  assert.equal(body.toolConfig.functionCallingConfig.mode, "AUTO");
  assert.equal(body.generationConfig.maxOutputTokens, 4000);
  assert.equal(out.stopReason, "end_turn");
  assert.equal(out.text, '{"reply":"hi"}');
});

test("parses function calls, ignores thought text, and echoes parts (thought signatures) back", async () => {
  const parts = [
    { text: "thinking...", thought: true },
    { functionCall: { name: "search_packages", args: { destinations: ["varanasi"] } }, thoughtSignature: "sig123" },
  ];
  const f = fakeFetch([candidate(parts)]);
  const p = createGeminiProvider(config, { fetch: f });
  const out = await p.createMessage({ system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: toolDefinitions });
  assert.equal(out.stopReason, "tool_use");
  assert.equal(out.text, "");
  assert.equal(out.toolCalls[0].name, "search_packages");
  assert.deepEqual(out.toolCalls[0].input, { destinations: ["varanasi"] });

  const echoed = p.assistantMessage(out);
  assert.equal(echoed.role, "model");
  assert.equal(echoed.parts[1].thoughtSignature, "sig123");

  const resp = p.toolResultMessage(
    [{ id: out.toolCalls[0].id, name: "search_packages", content: '{"matches":[]}', isError: false }],
    "wrap up"
  );
  assert.equal(resp.role, "user");
  assert.deepEqual(resp.parts[0].functionResponse, { name: "search_packages", response: { result: { matches: [] } } });
  assert.equal(resp.parts[1].text, "wrap up");
});

test("maps finish reasons and blocked prompts", async () => {
  const mk = (r) => createGeminiProvider(config, { fetch: fakeFetch([r]) });
  const args = { system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: [] };
  assert.equal((await mk(candidate([{ text: "" }], "SAFETY")).createMessage(args)).stopReason, "refusal");
  assert.equal((await mk(candidate([{ text: "abc" }], "MAX_TOKENS")).createMessage(args)).stopReason, "max_tokens");
  assert.equal((await mk({ body: { promptFeedback: { blockReason: "SAFETY" } } }).createMessage(args)).stopReason, "refusal");
});

test("classifies HTTP and network errors", async () => {
  const args = { system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: [] };
  const cases = [
    [{ status: 429, body: { error: { message: "quota" } } }, "rate_limited"],
    [{ status: 403, body: { error: { message: "bad key" } } }, "auth"],
    [{ status: 503, body: {} }, "unavailable"],
    [{ status: 400, body: { error: { message: "bad" } } }, "bad_request"],
    [new TypeError("fetch failed"), "unavailable"],
  ];
  for (const [resp, kind] of cases) {
    const p = createGeminiProvider(config, { fetch: fakeFetch([resp]) });
    await assert.rejects(p.createMessage(args), (e) => p.classifyError(e) === kind);
  }
});

test("times out slow requests", async () => {
  const slow = (_url, init) =>
    new Promise((_res, rej) => init.signal.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }))));
  const p = createGeminiProvider({ ...config, timeoutMs: 50 }, { fetch: slow });
  await assert.rejects(
    p.createMessage({ system: [{ text: "s" }], messages: [{ role: "user", content: "x" }], tools: [] }),
    (e) => p.classifyError(e) === "timeout"
  );
});

test("end-to-end tool loop through the Gemini adapter returns DB-backed cards", async () => {
  installMockModels();
  const f = fakeFetch([
    candidate([{ functionCall: { name: "search_packages", args: { destinations: ["varanasi"] } } }]),
    candidate([{ text: '{"reply":"Try Varanasi Classic.","recommendedPackageSlugs":["varanasi-classic","fake-one"],"recommendedHotelSlugs":[],"itinerary":null,"suggestions":["More?"]}' }]),
  ]);
  setAiProviderForTesting(createGeminiProvider(config, { fetch: f }));
  try {
    const res = await chat({ messages: [{ role: "user", content: "Varanasi trip" }] });
    assert.equal(res.reply, "Try Varanasi Classic.");
    assert.deepEqual(res.packages.map((p) => p.slug), ["varanasi-classic"]);
    assert.equal(res.packages[0].price, 8999);
    // Second request carries the model's function call and our function response.
    const second = f.seen[1].body.contents;
    assert.equal(second.at(-2).role, "model");
    assert.ok(second.at(-2).parts[0].functionCall);
    assert.equal(second.at(-1).parts[0].functionResponse.name, "search_packages");
  } finally {
    setAiProviderForTesting(null);
  }
});
