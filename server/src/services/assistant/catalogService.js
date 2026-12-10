import Package from "../../models/Package.js";
import Destination from "../../models/Destination.js";
import Hotel from "../../models/Hotel.js";
import SiteContent from "../../models/SiteContent.js";
import env from "../../config/env.js";
import { cacheWrap, cacheKeys } from "../cacheService.js";

/**
 * Read-only catalogue access for the AI assistant.
 *
 * This is the ONLY way the assistant touches the database. Every query:
 *   - reads active records only,
 *   - uses a fixed field projection (no user/booking/payment data can leak),
 *   - returns plain, size-capped, markup-free text.
 *
 * Database text is treated as untrusted data: it is stripped of markup and
 * control characters and truncated before the model sees it.
 *
 * The package snapshot is cached under the `packages:` prefix on purpose — the
 * existing package write path already clears that whole namespace, so a
 * manager's edit invalidates the assistant's view with no extra wiring.
 */

const CATALOGUE_KEY = "packages:assistant:catalogue";
const MAX_CATALOGUE = 200;

/** Strip markup/control chars, collapse whitespace, cap length. */
export function clean(value, max = 400) {
  if (value === null || value === undefined) return "";
  let s = String(value)
    .replace(/<[^>]*>/g, " ")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > max) s = `${s.slice(0, max - 1).trimEnd()}…`;
  return s;
}

const cleanList = (arr, maxItems = 8, maxLen = 160) =>
  (Array.isArray(arr) ? arr : []).slice(0, maxItems).map((x) => clean(x, maxLen)).filter(Boolean);

const isSlug = (s) => typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(s);

// ---------------------------------------------------------------------------
// Packages
// ---------------------------------------------------------------------------

async function loadCatalogue() {
  return cacheWrap(CATALOGUE_KEY, env.redis.catalogueTtl, async () => {
    const docs = await Package.find({ isActive: true })
      .select("slug title destinations duration nights price originalPrice priceOnRequest currency badge summary highlights itinerary.title rating reviewCount isFeatured bookingCount")
      .populate("destinations", "slug name state")
      .sort({ isFeatured: -1, bookingCount: -1, createdAt: -1 })
      .limit(MAX_CATALOGUE)
      .lean();

    return docs.map((p) => ({
      slug: p.slug,
      title: clean(p.title, 120),
      destinations: (p.destinations || [])
        .filter((d) => d && typeof d === "object")
        .map((d) => ({ slug: d.slug, name: clean(d.name, 60), state: clean(d.state, 60) })),
      duration: clean(p.duration, 60),
      nights: p.nights,
      days: (p.nights ?? 0) + 1,
      price: p.priceOnRequest ? null : p.price,
      originalPrice: p.priceOnRequest ? null : p.originalPrice ?? null,
      priceOnRequest: Boolean(p.priceOnRequest),
      currency: p.currency || "INR",
      badge: clean(p.badge, 40),
      summary: clean(p.summary, 320),
      highlights: cleanList(p.highlights, 5, 140),
      dayTitles: cleanList((p.itinerary || []).map((d) => d.title), 12, 80),
      rating: p.rating ?? 0,
      reviewCount: p.reviewCount ?? 0,
    }));
  });
}

const words = (s) =>
  String(s || "")
    .toLowerCase()
    .split(/[^a-z0-9ऀ-ॿ]+/)
    .filter((w) => w.length > 2);

/**
 * Filter + rank the active catalogue. All arguments optional.
 * Returns the matching packages and how many active packages exist in total,
 * so the model can tell "nothing matches" apart from "nothing exists".
 */
export async function searchPackages({ destinations, minNights, maxNights, budgetMax, keywords } = {}) {
  const all = await loadCatalogue();
  const destWanted = (destinations || []).map((d) => String(d).toLowerCase().trim()).filter(Boolean);
  const kw = words((keywords || []).join(" "));

  const scored = [];
  for (const p of all) {
    if (typeof minNights === "number" && p.nights < minNights) continue;
    if (typeof maxNights === "number" && p.nights > maxNights) continue;
    if (typeof budgetMax === "number" && !p.priceOnRequest && p.price > budgetMax) continue;

    let score = 0;
    if (destWanted.length) {
      const hit = p.destinations.some((d) =>
        destWanted.some((w) => d.slug === w || d.name.toLowerCase().includes(w) || w.includes(d.name.toLowerCase()))
      );
      const inText = destWanted.some((w) => `${p.title} ${p.summary}`.toLowerCase().includes(w));
      if (!hit && !inText) continue;
      score += hit ? 5 : 2;
    }
    if (kw.length) {
      const hay = new Set(words([p.title, p.summary, p.badge, ...p.highlights, ...p.dayTitles,
        ...p.destinations.map((d) => d.name)].join(" ")));
      const matches = kw.filter((w) => hay.has(w)).length;
      if (matches === 0 && !destWanted.length) continue;
      score += matches;
    }
    scored.push({ p, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    totalActivePackages: all.length,
    matches: scored.slice(0, 8).map(({ p }) => p),
  };
}

export async function getPackageDetails(slug) {
  if (!isSlug(slug)) return null;
  const p = await Package.findOne({ slug, isActive: true })
    .select("slug title destinations duration nights price originalPrice priceOnRequest currency badge summary highlights inclusions exclusions itinerary hotels meals transportation pickupPoints cancellationPolicy roomOptions mealOptions rating reviewCount")
    .populate("destinations", "slug name state")
    .populate("pickupPoints", "name city")
    .lean();
  if (!p) return null;

  return {
    slug: p.slug,
    title: clean(p.title, 120),
    destinations: (p.destinations || []).filter(Boolean).map((d) => ({ slug: d.slug, name: clean(d.name, 60) })),
    duration: clean(p.duration, 60),
    nights: p.nights,
    days: (p.nights ?? 0) + 1,
    price: p.priceOnRequest ? null : p.price,
    originalPrice: p.priceOnRequest ? null : p.originalPrice ?? null,
    priceOnRequest: Boolean(p.priceOnRequest),
    currency: p.currency || "INR",
    summary: clean(p.summary, 600),
    highlights: cleanList(p.highlights, 8),
    inclusions: cleanList(p.inclusions, 15),
    exclusions: cleanList(p.exclusions, 10),
    itinerary: (p.itinerary || []).slice(0, 15).map((d) => ({
      day: d.day,
      title: clean(d.title, 100),
      details: clean(d.body, 300),
    })),
    hotels: (p.hotels || []).slice(0, 6).map((h) => ({ name: clean(h.name, 80), stars: h.stars, city: clean(h.city, 60) })),
    meals: clean(p.meals, 200),
    transportation: clean(p.transportation, 200),
    pickupPoints: (p.pickupPoints || []).filter(Boolean).slice(0, 8).map((pp) => `${clean(pp.name, 80)} (${clean(pp.city, 40)})`),
    roomOptions: cleanList(p.roomOptions, 6, 40),
    mealOptions: cleanList(p.mealOptions, 6, 40),
    cancellationPolicy: clean(p.cancellationPolicy, 400),
    rating: p.rating ?? 0,
    reviewCount: p.reviewCount ?? 0,
  };
}

/** Card data for the UI — fetched fresh by slug, so prices come from the DB. */
export async function getPackageCards(slugs) {
  const wanted = [...new Set((slugs || []).filter(isSlug))].slice(0, 4);
  if (!wanted.length) return [];
  const docs = await Package.find({ slug: { $in: wanted }, isActive: true })
    .select("slug title heroImageUrl duration nights price originalPrice priceOnRequest currency badge rating reviewCount summary destinations")
    .populate("destinations", "name")
    .lean();
  const bySlug = new Map(docs.map((d) => [d.slug, d]));
  return wanted
    .map((s) => bySlug.get(s))
    .filter(Boolean)
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      image: p.heroImageUrl,
      duration: p.duration,
      nights: p.nights,
      price: p.priceOnRequest ? null : p.price,
      originalPrice: p.priceOnRequest ? null : p.originalPrice ?? null,
      priceOnRequest: Boolean(p.priceOnRequest),
      currency: p.currency || "INR",
      badge: p.badge || "",
      rating: p.rating ?? 0,
      reviewCount: p.reviewCount ?? 0,
      summary: clean(p.summary, 220),
      destinations: (p.destinations || []).filter(Boolean).map((d) => d.name),
    }));
}

// ---------------------------------------------------------------------------
// Destinations
// ---------------------------------------------------------------------------

export async function listDestinations() {
  const docs = await Destination.find({ isActive: true })
    .select("slug name state tagline typicalDuration startingFromPrice")
    .sort({ displayOrder: 1, name: 1 })
    .limit(100)
    .lean();
  return docs.map((d) => ({
    slug: d.slug,
    name: clean(d.name, 60),
    state: clean(d.state, 60),
    tagline: clean(d.tagline, 140),
    typicalDuration: clean(d.typicalDuration, 60),
    startingFromPrice: d.startingFromPrice ?? null,
  }));
}

export async function getDestinationDetails(slug) {
  if (!isSlug(slug)) return null;
  const d = await Destination.findOne({ slug, isActive: true })
    .select("slug name state tagline summary highlights placesToVisit temples bestTimeToVisit gettingThere tips typicalDuration startingFromPrice")
    .lean();
  if (!d) return null;
  const related = await Package.find({ destinations: d._id, isActive: true }).select("slug title").limit(10).lean();

  return {
    slug: d.slug,
    name: clean(d.name, 60),
    state: clean(d.state, 60),
    tagline: clean(d.tagline, 140),
    summary: clean(d.summary, 500),
    highlights: cleanList(d.highlights, 8),
    placesToVisit: (d.placesToVisit || []).slice(0, 12).map((p) => ({ name: clean(p.name, 80), about: clean(p.body, 200) })),
    temples: (d.temples || []).slice(0, 12).map((t) => ({ name: clean(t.name, 80), note: clean(t.note, 160) })),
    bestTimeToVisit: clean(d.bestTimeToVisit, 200),
    gettingThere: clean(d.gettingThere, 300),
    tips: cleanList(d.tips, 6, 200),
    typicalDuration: clean(d.typicalDuration, 60),
    startingFromPrice: d.startingFromPrice ?? null,
    relatedPackages: related.map((p) => ({ slug: p.slug, title: clean(p.title, 120) })),
  };
}

// ---------------------------------------------------------------------------
// Hotels
// ---------------------------------------------------------------------------

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function searchHotels({ city, pureVegOnly, walkingDistanceToTemple, maxPricePerNight } = {}) {
  const filter = { isActive: true };
  if (city) filter.city = new RegExp(`^${escapeRegex(clean(city, 60))}$`, "i");
  if (pureVegOnly) filter.pureVegOnly = true;
  if (walkingDistanceToTemple) filter.walkingDistanceToTemple = true;
  if (typeof maxPricePerNight === "number") filter.startingPrice = { $lte: maxPricePerNight };

  const docs = await Hotel.find(filter)
    .select("slug name city starRating startingPrice summary amenities pureVegOnly sattvicFoodAvailable templeShuttleAvailable walkingDistanceToTemple tags rating reviewCount")
    .sort({ isFeatured: -1, rating: -1 })
    .limit(6)
    .lean();

  return docs.map((h) => ({
    slug: h.slug,
    name: clean(h.name, 100),
    city: clean(h.city, 60),
    starRating: h.starRating,
    startingPricePerNight: h.startingPrice || null,
    summary: clean(h.summary, 220),
    amenities: cleanList(h.amenities, 6, 40),
    pureVegOnly: Boolean(h.pureVegOnly),
    sattvicFoodAvailable: Boolean(h.sattvicFoodAvailable),
    templeShuttleAvailable: Boolean(h.templeShuttleAvailable),
    walkingDistanceToTemple: Boolean(h.walkingDistanceToTemple),
    tags: cleanList(h.tags, 5, 30),
    rating: h.rating ?? 0,
  }));
}

export async function getHotelCards(slugs) {
  const wanted = [...new Set((slugs || []).filter(isSlug))].slice(0, 3);
  if (!wanted.length) return [];
  const docs = await Hotel.find({ slug: { $in: wanted }, isActive: true })
    .select("slug name city heroImageUrl starRating startingPrice rating reviewCount")
    .lean();
  const bySlug = new Map(docs.map((d) => [d.slug, d]));
  return wanted
    .map((s) => bySlug.get(s))
    .filter(Boolean)
    .map((h) => ({
      slug: h.slug,
      name: h.name,
      city: h.city,
      image: h.heroImageUrl,
      starRating: h.starRating,
      startingPrice: h.startingPrice || null,
      rating: h.rating ?? 0,
      reviewCount: h.reviewCount ?? 0,
    }));
}

// ---------------------------------------------------------------------------
// ViaTrip services (from manager-edited site content)
// ---------------------------------------------------------------------------

export async function getViatripServices() {
  const doc = await cacheWrap(cacheKeys.siteContent(), env.redis.siteContentTtl, async () => {
    const fresh = await SiteContent.getSingleton();
    return fresh.toObject();
  });
  const cards = (section, key) =>
    (doc?.[section]?.[key] || []).slice(0, 10).map((c) => ({ title: clean(c.title, 80), details: clean(c.body, 240) }));

  return {
    brand: clean(doc?.brand?.name || "ViaTrip", 40),
    services: cards("whyChooseUs", "pillars"),
    howBookingWorks: cards("process", "steps"),
    contact: {
      phone: clean(doc?.contact?.phone, 40),
      email: clean(doc?.contact?.email, 80),
      whatsapp: clean(doc?.contact?.whatsapp, 40),
    },
  };
}
