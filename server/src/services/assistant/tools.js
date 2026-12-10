import * as catalog from "./catalogService.js";

/**
 * The whitelisted, read-only tools the assistant may call.
 *
 * Every property is listed in `required` and nullable instead of optional —
 * this keeps the schemas valid for strict tool use. Inputs are still
 * re-validated in code below before any query runs: the model's arguments are
 * untrusted.
 */

const nullable = (schema) => ({ anyOf: [schema, { type: "null" }] });
const strArray = { type: "array", items: { type: "string" } };

export const toolDefinitions = [
  {
    name: "search_packages",
    description:
      "Search ViaTrip's ACTIVE tour packages. Use this before recommending any package. " +
      "Filters are optional (pass null to skip). `destinations` are city names or slugs (e.g. 'varanasi', 'Ayodhya'). " +
      "`keywords` are themes such as 'rama', 'jyotirlinga', 'krishna', 'ganga aarti', 'family'. " +
      "Returns compact package summaries and the total number of active packages.",
    input_schema: {
      type: "object",
      properties: {
        destinations: nullable(strArray),
        minNights: nullable({ type: "integer" }),
        maxNights: nullable({ type: "integer" }),
        budgetMax: nullable({ type: "number" }),
        keywords: nullable(strArray),
      },
      required: ["destinations", "minNights", "maxNights", "budgetMax", "keywords"],
      additionalProperties: false,
    },
  },
  {
    name: "get_package_details",
    description:
      "Get full details for one active package by slug: day-wise itinerary, inclusions, exclusions, hotels, meals, transport, pickup points and cancellation policy.",
    input_schema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "list_destinations",
    description: "List the sacred destinations ViaTrip currently covers, with typical duration and starting price.",
    input_schema: { type: "object", properties: {}, required: [], additionalProperties: false },
  },
  {
    name: "get_destination_details",
    description:
      "Get details for one destination by slug: temples, places to visit, best time to visit, how to get there, tips and related packages.",
    input_schema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
      additionalProperties: false,
    },
  },
  {
    name: "search_hotels",
    description:
      "Search ViaTrip partner hotels that can be booked on the website. Filters are optional (pass null to skip).",
    input_schema: {
      type: "object",
      properties: {
        city: nullable({ type: "string" }),
        pureVegOnly: nullable({ type: "boolean" }),
        walkingDistanceToTemple: nullable({ type: "boolean" }),
        maxPricePerNight: nullable({ type: "number" }),
      },
      required: ["city", "pureVegOnly", "walkingDistanceToTemple", "maxPricePerNight"],
      additionalProperties: false,
    },
  },
  {
    name: "get_viatrip_services",
    description:
      "Get the services ViaTrip offers (as published on the website), how booking works, and contact details. Use before describing what ViaTrip arranges.",
    input_schema: { type: "object", properties: {}, required: [], additionalProperties: false },
  },
];

// --- Input coercion: anything malformed becomes "no filter" -----------------
const asInt = (v, min = 0, max = 60) =>
  Number.isInteger(v) && v >= min && v <= max ? v : undefined;
const asNum = (v) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 1e8 ? v : undefined);
const asStrs = (v, n = 6) =>
  Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => x.slice(0, 60)).slice(0, n) : undefined;
const asStr = (v, n = 100) => (typeof v === "string" ? v.slice(0, n).trim().toLowerCase() : "");

const handlers = {
  search_packages: (i) =>
    catalog.searchPackages({
      destinations: asStrs(i.destinations),
      minNights: asInt(i.minNights),
      maxNights: asInt(i.maxNights),
      budgetMax: asNum(i.budgetMax),
      keywords: asStrs(i.keywords, 10),
    }),
  get_package_details: async (i) =>
    (await catalog.getPackageDetails(asStr(i.slug))) ?? { error: "No active package with that slug." },
  list_destinations: () => catalog.listDestinations(),
  get_destination_details: async (i) =>
    (await catalog.getDestinationDetails(asStr(i.slug))) ?? { error: "No active destination with that slug." },
  search_hotels: (i) =>
    catalog.searchHotels({
      city: typeof i.city === "string" ? i.city : undefined,
      pureVegOnly: i.pureVegOnly === true,
      walkingDistanceToTemple: i.walkingDistanceToTemple === true,
      maxPricePerNight: asNum(i.maxPricePerNight),
    }),
  get_viatrip_services: () => catalog.getViatripServices(),
};

/**
 * Run one tool call. Returns `{ content, isError, seen }` where `seen` lists
 * the package/hotel slugs that this result showed the model — the only slugs
 * the final answer is allowed to recommend.
 */
export async function runTool(name, input) {
  const handler = handlers[name];
  if (!handler) return { content: JSON.stringify({ error: "Unknown tool." }), isError: true, seen: emptySeen() };

  try {
    const result = await handler(input && typeof input === "object" ? input : {});
    return { content: JSON.stringify(result), isError: false, seen: collectSeen(name, result) };
  } catch (err) {
    console.error(`[assistant] tool ${name} failed:`, err.message);
    return { content: JSON.stringify({ error: "Lookup failed. Try again or continue without it." }), isError: true, seen: emptySeen() };
  }
}

const emptySeen = () => ({ packages: [], hotels: [] });

function collectSeen(name, result) {
  const seen = emptySeen();
  if (!result || result.error) return seen;
  if (name === "search_packages") seen.packages = result.matches.map((p) => p.slug);
  if (name === "get_package_details") seen.packages = [result.slug];
  if (name === "get_destination_details") seen.packages = (result.relatedPackages || []).map((p) => p.slug);
  if (name === "search_hotels") seen.hotels = result.map((h) => h.slug);
  return seen;
}
