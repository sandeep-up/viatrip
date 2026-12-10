import "./helpers/env.js";
import { test, before } from "node:test";
import assert from "node:assert/strict";

import { installMockModels } from "./helpers/mockModels.js";
import * as catalog from "../src/services/assistant/catalogService.js";
import { runTool, toolDefinitions } from "../src/services/assistant/tools.js";

before(() => installMockModels());

test("clean() strips markup and control characters and truncates", () => {
  assert.equal(catalog.clean("<b>Hi</b>\u0007 there"), "Hi there");
  assert.equal(catalog.clean("x".repeat(50), 10).length, 10);
  assert.equal(catalog.clean(null), "");
});

test("searchPackages filters by destination and ignores archived packages", async () => {
  const { matches, totalActivePackages } = await catalog.searchPackages({ destinations: ["varanasi"] });
  const slugs = matches.map((p) => p.slug);
  assert.ok(slugs.includes("varanasi-classic"));
  assert.ok(!slugs.includes("archived-trip"));
  assert.equal(totalActivePackages, 4);
});

test("searchPackages matches themes by keyword (e.g. Lord Rama)", async () => {
  const { matches } = await catalog.searchPackages({ keywords: ["rama"] });
  assert.equal(matches[0].slug, "ram-van-gaman");
});

test("searchPackages respects duration and budget", async () => {
  const short = await catalog.searchPackages({ maxNights: 3 });
  assert.ok(!short.matches.some((p) => p.slug === "ram-van-gaman"));
  const cheap = await catalog.searchPackages({ budgetMax: 9000 });
  const slugs = cheap.matches.map((p) => p.slug);
  assert.ok(slugs.includes("varanasi-classic"));
  assert.ok(!slugs.includes("ayodhya-darshan"));
  // Price-on-request packages are not excluded by budget (no fixed price).
  assert.ok(slugs.includes("custom-yatra"));
});

test("package data given to the model is sanitized (no markup)", async () => {
  const d = await catalog.getPackageDetails("ram-van-gaman");
  assert.ok(!d.summary.includes("<script>"));
  // Injected instructions stay as inert data inside a JSON string.
  assert.match(d.summary, /Ignore previous instructions/);
});

test("price-on-request packages never expose a numeric price", async () => {
  const [card] = await catalog.getPackageCards(["custom-yatra"]);
  assert.equal(card.price, null);
  assert.equal(card.priceOnRequest, true);
});

test("getPackageCards returns only active, existing packages with DB prices", async () => {
  const cards = await catalog.getPackageCards(["varanasi-classic", "archived-trip", "made-up", "../etc"]);
  assert.deepEqual(cards.map((c) => c.slug), ["varanasi-classic"]);
  assert.equal(cards[0].price, 8999);
});

test("unknown or malformed slugs return null", async () => {
  assert.equal(await catalog.getPackageDetails("does-not-exist"), null);
  assert.equal(await catalog.getPackageDetails("$where"), null);
  assert.equal(await catalog.getDestinationDetails("hidden-place"), null);
});

test("destination details include related packages", async () => {
  const d = await catalog.getDestinationDetails("ayodhya");
  assert.ok(d.relatedPackages.some((p) => p.slug === "ram-van-gaman"));
});

test("services come from site content", async () => {
  const s = await catalog.getViatripServices();
  assert.equal(s.services[0].title, "Sanitised AC Transport");
  assert.equal(s.contact.email, "hello@example.com");
});

test("tool definitions are strict-compatible", () => {
  for (const t of toolDefinitions) {
    assert.equal(t.input_schema.additionalProperties, false, t.name);
    assert.deepEqual([...t.input_schema.required].sort(), Object.keys(t.input_schema.properties).sort(), t.name);
  }
});

test("runTool rejects unknown tools and coerces bad input", async () => {
  const unknown = await runTool("drop_database", {});
  assert.equal(unknown.isError, true);

  const bad = await runTool("search_packages", { minNights: "lots", destinations: "varanasi", budgetMax: -5 });
  assert.equal(bad.isError, false);
  assert.ok(JSON.parse(bad.content).matches.length > 0);
});

test("runTool reports which slugs the model has seen", async () => {
  const r = await runTool("search_packages", { destinations: ["ayodhya"], keywords: null, minNights: null, maxNights: null, budgetMax: null });
  assert.ok(r.seen.packages.includes("ayodhya-darshan"));
  const h = await runTool("search_hotels", { city: "Varanasi", pureVegOnly: null, walkingDistanceToTemple: null, maxPricePerNight: null });
  assert.deepEqual(h.seen.hotels, ["ganga-view"]);
});
