import ApiError from "../../utils/ApiError.js";
import { getAiProvider } from "../ai/index.js";
import { toolDefinitions, runTool } from "./tools.js";
import { STABLE_INSTRUCTIONS, dynamicContext, OUTPUT_SCHEMA } from "./systemPrompt.js";
import { getPackageCards, getHotelCards, clean } from "./catalogService.js";

/**
 * Orchestrates one assistant turn:
 *   conversation → model ⇄ read-only tools (bounded) → structured answer →
 *   server-side validation → cards built from the database.
 *
 * Nothing is persisted. The client sends the recent history each time.
 */

export const MAX_TOOL_ROUNDS = 4;

const FINAL_ROUND_NOTE =
  "Lookup limit reached for this message. Answer now using only the information already retrieved, in the required JSON format.";

export async function chat({ messages, page, today = new Date().toISOString().slice(0, 10) }) {
  const provider = getAiProvider();
  if (!provider) throw new ApiError(503, "The trip planner is not available right now.");

  const system = [
    { text: STABLE_INSTRUCTIONS, cache: true },
    { text: dynamicContext({ today, page }) },
  ];

  const convo = messages.map((m) => ({ role: m.role, content: m.content }));
  const seen = { packages: new Set(), hotels: new Set() };

  let result;
  for (let round = 1; round <= MAX_TOOL_ROUNDS + 1; round++) {
    result = await callProvider(provider, { system, messages: convo, tools: toolDefinitions, outputSchema: OUTPUT_SCHEMA });

    if (result.stopReason !== "tool_use" || result.toolCalls.length === 0) break;

    if (round > MAX_TOOL_ROUNDS) {
      // The model kept asking for tools after its final allowance.
      return fallbackAnswer();
    }

    const outputs = await Promise.all(
      result.toolCalls.map(async (call) => {
        const out = await runTool(call.name, call.input);
        out.seen.packages.forEach((s) => seen.packages.add(s));
        out.seen.hotels.forEach((s) => seen.hotels.add(s));
        return { id: call.id, name: call.name, nativeId: call.nativeId, content: out.content, isError: out.isError };
      })
    );

    convo.push(provider.assistantMessage(result));
    convo.push(provider.toolResultMessage(outputs, round === MAX_TOOL_ROUNDS ? FINAL_ROUND_NOTE : null));
  }

  if (result.stopReason === "refusal") {
    return {
      ...fallbackAnswer(),
      reply: "I'm sorry, I can't help with that. I'm happy to help you plan a pilgrimage or explore ViaTrip packages, though!",
    };
  }

  // Providers without native JSON mode can occasionally answer in prose;
  // that is still a usable reply (just without cards).
  const parsed = parseAnswer(result.text) ?? plainTextAnswer(result.text);
  if (!parsed) return fallbackAnswer();

  const answer = sanitizeAnswer(parsed);

  // Only recommend what the tools actually returned this turn — a slug the
  // model made up (or remembered) never becomes a card.
  const pkgSlugs = answer.recommendedPackageSlugs.filter((s) => seen.packages.has(s));
  const hotelSlugs = answer.recommendedHotelSlugs.filter((s) => seen.hotels.has(s));

  const [packages, hotels] = await Promise.all([getPackageCards(pkgSlugs), getHotelCards(hotelSlugs)]);

  return {
    reply: answer.reply,
    packages,
    hotels,
    itinerary: answer.itinerary,
    suggestions: answer.suggestions,
  };
}

async function callProvider(provider, args) {
  try {
    return await provider.createMessage(args);
  } catch (err) {
    const kind = provider.classifyError(err);
    // Log details server-side only; the client gets a friendly, generic message.
    console.error(`[assistant] provider error (${kind}):`, err?.status ?? "", err?.message);
    if (kind === "timeout") throw new ApiError(504, "The trip planner took too long to respond. Please try again.");
    if (kind === "rate_limited") throw new ApiError(503, "The trip planner is busy right now. Please try again in a minute.");
    throw new ApiError(503, "The trip planner is temporarily unavailable. Please try again shortly.");
  }
}

function plainTextAnswer(text) {
  const t = String(text || "").trim();
  if (!t || t.startsWith("{") || t.startsWith("```")) return null;
  return { reply: t, recommendedPackageSlugs: [], recommendedHotelSlugs: [], itinerary: null, suggestions: [] };
}

function parseAnswer(text) {
  if (!text) return null;
  // Tolerate a ```json fence around the object.
  text = String(text).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const obj = JSON.parse(text);
    return obj && typeof obj === "object" && typeof obj.reply === "string" ? obj : null;
  } catch {
    // Structured output should always parse; if it somehow didn't, try the
    // outermost JSON object before giving up.
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      const obj = JSON.parse(text.slice(start, end + 1));
      return typeof obj?.reply === "string" ? obj : null;
    } catch {
      return null;
    }
  }
}

/** Strip markup and links, cap sizes. The UI renders plain text only. */
function plain(value, max) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/\bhttps?:\/\/\S+/gi, "")
    .replace(/\bwww\.\S+/gi, "")
    .slice(0, max)
    .trim();
}

const slugList = (v) =>
  (Array.isArray(v) ? v : [])
    .filter((s) => typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(s))
    .slice(0, 3);

export function sanitizeAnswer(obj) {
  const reply = plain(obj.reply, 4000)
    // Keep line breaks, collapse runs of blank lines.
    .replace(/\n{3,}/g, "\n\n");

  let itinerary = null;
  const it = obj.itinerary;
  if (it && typeof it === "object" && Array.isArray(it.days) && it.days.length) {
    itinerary = {
      title: clean(plain(it.title, 120), 120) || "Suggested plan",
      summary: clean(plain(it.summary, 400), 400),
      days: it.days.slice(0, 14).map((d, i) => ({
        day: Number.isInteger(d?.day) ? d.day : i + 1,
        location: clean(plain(d?.location, 80), 80),
        title: clean(plain(d?.title, 120), 120),
        activities: (Array.isArray(d?.activities) ? d.activities : [])
          .slice(0, 8)
          .map((a) => clean(plain(a, 200), 200))
          .filter(Boolean),
        note: clean(plain(d?.note, 240), 240),
      })),
    };
  }

  const suggestions = (Array.isArray(obj.suggestions) ? obj.suggestions : [])
    .filter((s) => typeof s === "string")
    .map((s) => clean(plain(s, 80), 80))
    .filter(Boolean)
    .slice(0, 4);

  return {
    reply: reply || "Could you tell me a little more about the trip you have in mind?",
    recommendedPackageSlugs: slugList(obj.recommendedPackageSlugs),
    recommendedHotelSlugs: slugList(obj.recommendedHotelSlugs),
    itinerary,
    suggestions,
  };
}

function fallbackAnswer() {
  return {
    reply:
      "I'm sorry, I couldn't put that answer together just now. Could you rephrase or share a little more about your trip — how many days you have and which places interest you?",
    packages: [],
    hotels: [],
    itinerary: null,
    suggestions: ["I have 3 days. Where should I go?", "Show me Varanasi packages"],
  };
}
