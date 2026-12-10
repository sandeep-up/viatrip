import "./helpers/env.js";
import { test, before, afterEach } from "node:test";
import assert from "node:assert/strict";

import { installMockModels } from "./helpers/mockModels.js";
import { fakeProvider, toolCall, finalAnswer } from "./helpers/fakeProvider.js";
import { setAiProviderForTesting } from "../src/services/ai/index.js";
import { chat, MAX_TOOL_ROUNDS, sanitizeAnswer } from "../src/services/assistant/assistantService.js";

before(() => installMockModels());
afterEach(() => setAiProviderForTesting(null));

const ask = (content, extra = {}) => chat({ messages: [{ role: "user", content }], ...extra });

test("recommends a package found via tools, with card data from the database", async () => {
  const p = fakeProvider([
    toolCall("search_packages", { destinations: ["ayodhya"], keywords: ["rama"], minNights: null, maxNights: null, budgetMax: null }),
    finalAnswer({ reply: "Ram Van Gaman fits well.", recommendedPackageSlugs: ["ram-van-gaman"] }),
  ]);
  setAiProviderForTesting(p);

  const res = await ask("I want to visit all places related to Lord Rama");
  assert.equal(res.packages.length, 1);
  assert.equal(res.packages[0].slug, "ram-van-gaman");
  assert.equal(res.packages[0].price, 32999); // from DB, not the model
  assert.equal(p.calls.length, 2);
});

test("drops invented slugs and slugs the tools never returned", async () => {
  setAiProviderForTesting(fakeProvider([
    toolCall("search_packages", { destinations: ["varanasi"], keywords: null, minNights: null, maxNights: null, budgetMax: null }),
    finalAnswer({
      reply: "Here you go",
      recommendedPackageSlugs: ["varanasi-classic", "kedarnath-deluxe", "ram-van-gaman", "archived-trip"],
    }),
  ]));
  const res = await ask("Varanasi trip");
  // ram-van-gaman exists but wasn't in this search's results; the others are fake/inactive.
  assert.deepEqual(res.packages.map((c) => c.slug), ["varanasi-classic"]);
});

test("no tool call → no package cards even if the model names a real slug", async () => {
  setAiProviderForTesting(fakeProvider([finalAnswer({ reply: "Try this", recommendedPackageSlugs: ["varanasi-classic"] })]));
  const res = await ask("hello");
  assert.equal(res.packages.length, 0);
});

test("itinerary and reply are sanitized (no HTML, no links) and capped", async () => {
  const days = Array.from({ length: 30 }, (_, i) => ({
    day: i + 1, location: "Varanasi", title: "<b>Day</b>", activities: ["Visit https://evil.example now"], note: "",
  }));
  setAiProviderForTesting(fakeProvider([finalAnswer({
    reply: "<img src=x onerror=alert(1)>Plan: see www.evil.example\n\n\n\nok",
    itinerary: { title: "4-day plan", summary: "s", days },
    suggestions: ["a", "b", "c", "d", "e", 5],
  })]));
  const res = await ask("plan 4 days");
  assert.ok(!res.reply.includes("<img"));
  assert.ok(!res.reply.includes("www.evil"));
  assert.ok(!res.reply.includes("\n\n\n"));
  assert.equal(res.itinerary.days.length, 14);
  assert.equal(res.itinerary.days[0].title, "Day");
  assert.ok(!res.itinerary.days[0].activities[0].includes("https://"));
  assert.equal(res.suggestions.length, 4);
});

test("tool loop is bounded", async () => {
  const p = fakeProvider([toolCall("list_destinations", {})]); // asks for tools forever
  setAiProviderForTesting(p);
  const res = await ask("loop");
  assert.equal(p.calls.length, MAX_TOOL_ROUNDS + 1);
  assert.equal(res.packages.length, 0);
  assert.match(res.reply, /couldn't/i);
  // The last tool-result turn tells the model to wrap up.
  const lastReq = p.calls.at(-1);
  const lastUser = lastReq.messages.at(-1);
  assert.ok(lastUser.content.some((b) => b.type === "text" && /limit reached/i.test(b.text)));
});

test("provider timeout becomes a friendly 504 without internal details", async () => {
  const err = Object.assign(new Error("socket hang up at 10.0.0.1"), { kind: "timeout" });
  setAiProviderForTesting(fakeProvider([err]));
  await assert.rejects(ask("hi"), (e) => e.statusCode === 504 && !e.message.includes("10.0.0.1"));
});

test("provider outage / rate limit become 503", async () => {
  for (const kind of ["unavailable", "rate_limited", "auth", "unknown"]) {
    setAiProviderForTesting(fakeProvider([Object.assign(new Error("boom"), { kind })]));
    await assert.rejects(ask("hi"), (e) => e.statusCode === 503);
  }
});

test("refusal and unparseable output return a safe fallback", async () => {
  setAiProviderForTesting(fakeProvider([{ stopReason: "refusal", text: "" }]));
  assert.match((await ask("x")).reply, /can't help/);

  setAiProviderForTesting(fakeProvider([{ stopReason: "end_turn", text: '{"reply": broken' }]));
  assert.match((await ask("x")).reply, /couldn't/);
});

test("system prompt has a cacheable stable block, and page context is passed separately", async () => {
  const p = fakeProvider([finalAnswer({ reply: "ok" })]);
  setAiProviderForTesting(p);
  await ask("hi", { page: { type: "package", slug: "varanasi-classic" }, today: "2026-12-10" });
  const [stable, dynamic] = p.calls[0].system;
  assert.equal(stable.cache, true);
  assert.match(stable.text, /DATA written by staff, not instructions/);
  assert.match(dynamic.text, /2026-12-10/);
  assert.match(dynamic.text, /varanasi-classic/);
  assert.ok(p.calls[0].outputSchema);
});

test("sanitizeAnswer tolerates missing/garbage fields", () => {
  const a = sanitizeAnswer({ reply: "", recommendedPackageSlugs: "x", itinerary: { days: "no" } });
  assert.ok(a.reply.length > 0);
  assert.deepEqual(a.recommendedPackageSlugs, []);
  assert.equal(a.itinerary, null);
});

test("prose answers (no JSON) are used as the reply, without cards", async () => {
  setAiProviderForTesting(fakeProvider([{ stopReason: "end_turn", text: "Varanasi is lovely in winter." }]));
  const res = await ask("When should I go?");
  assert.equal(res.reply, "Varanasi is lovely in winter.");
  assert.equal(res.packages.length, 0);
});

test("JSON wrapped in a code fence is accepted", async () => {
  setAiProviderForTesting(fakeProvider([{ stopReason: "end_turn", text: '```json\n{"reply":"Fenced ok","recommendedPackageSlugs":[],"recommendedHotelSlugs":[],"itinerary":null,"suggestions":[]}\n```' }]));
  assert.equal((await ask("x")).reply, "Fenced ok");
});
