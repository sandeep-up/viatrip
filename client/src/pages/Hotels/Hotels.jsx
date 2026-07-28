import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiX, HiSearch } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import CardSkeleton from "../../components/common/CardSkeleton";
import HotelCard from "../../components/common/HotelCard";
import Seo from "../../components/common/Seo";

import useFetch from "../../hooks/useFetch";
import { hotelsApi } from "../../services/resourceService";

const STAR_OPTIONS = [3, 4, 5];
const SORTS = [
  { value: "featured",   label: "Recommended" },
  { value: "price_asc",  label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "rating",     label: "Guest rating" },
];

/** Today / tomorrow as yyyy-mm-dd, for sensible date-input defaults and mins. */
const iso = (d) => d.toISOString().slice(0, 10);
const TODAY = iso(new Date());

function Hotels() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    city:     searchParams.get("city") ?? "",
    checkIn:  searchParams.get("checkIn") ?? "",
    checkOut: searchParams.get("checkOut") ?? "",
    guests:   searchParams.get("guests") ?? "2",
    stars:    searchParams.get("stars") ?? "",
    maxPrice: searchParams.get("maxPrice") ?? "",
    pureVeg:  searchParams.get("pureVeg") === "true",
    walkToTemple: searchParams.get("walkToTemple") === "true",
    sort:     searchParams.get("sort") ?? "featured",
  });

  const { data: cityData } = useFetch(() => hotelsApi.cities(), []);
  const cities = cityData || [];

  // Dates are only sent as a pair — a lone check-in can't filter availability.
  const datesReady = Boolean(filters.checkIn && filters.checkOut);

  const { data, loading } = useFetch(
    () =>
      hotelsApi.list({
        ...(filters.city ? { city: filters.city } : {}),
        ...(datesReady ? { checkIn: filters.checkIn, checkOut: filters.checkOut } : {}),
        ...(datesReady && filters.guests ? { guests: filters.guests } : {}),
        ...(filters.stars ? { stars: filters.stars } : {}),
        ...(filters.maxPrice ? { maxPrice: filters.maxPrice } : {}),
        ...(filters.pureVeg ? { pureVeg: "true" } : {}),
        ...(filters.walkToTemple ? { walkToTemple: "true" } : {}),
        sort: filters.sort,
        limit: 50,
      }),
    [
      filters.city, filters.checkIn, filters.checkOut, filters.guests,
      filters.stars, filters.maxPrice, filters.pureVeg, filters.walkToTemple, filters.sort,
    ]
  );

  const hotels = data?.items || [];

  const update = (key, value) => {
    const next = { ...filters, [key]: value };
    // Keep the range coherent: a check-out on or before check-in is meaningless.
    if (key === "checkIn" && next.checkOut && next.checkOut <= value) next.checkOut = "";
    setFilters(next);

    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v && v !== "false" && !(k === "sort" && v === "featured")) params.set(k, String(v));
    });
    setSearchParams(params, { replace: true });
  };

  const clear = () => {
    setFilters({
      city: "", checkIn: "", checkOut: "", guests: "2",
      stars: "", maxPrice: "", pureVeg: false, walkToTemple: false, sort: "featured",
    });
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters =
    filters.city || datesReady || filters.stars || filters.maxPrice ||
    filters.pureVeg || filters.walkToTemple;

  // Carried through to the detail page so the dates survive the click.
  const searchQuery = datesReady
    ? `?checkIn=${filters.checkIn}&checkOut=${filters.checkOut}&guests=${filters.guests}`
    : "";

  return (
    <>
      <Seo
        title="Hotels & Dharamshalas"
        description="Verified stays near temples and ghats across sacred India — pure-veg kitchens, temple shuttles and pilgrim-friendly service."
      />
      <PageHeader
        eyebrow="Stays"
        title="Hotels near the temples you're visiting"
        description="Every property is visited and verified by our team. Filter by city, dates and what matters to you — pure-veg kitchens, walking distance to the ghats, or a temple shuttle."
        crumbs={[{ label: "Home", to: "/" }, { label: "Hotels", to: "/hotels" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        {/* --- Search bar --- */}
        <div className="mb-6 rounded-3xl border border-cream-200 bg-white p-5 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)]">
          <div className="grid gap-4 md:grid-cols-4">
            <Field label="City">
              <select
                value={filters.city}
                onChange={(e) => update("city", e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-ink-900 outline-none"
              >
                <option value="">All cities</option>
                {cities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city} ({c.count})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Check in">
              <input
                type="date"
                min={TODAY}
                value={filters.checkIn}
                onChange={(e) => update("checkIn", e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-ink-900 outline-none"
              />
            </Field>

            <Field label="Check out">
              <input
                type="date"
                min={filters.checkIn || TODAY}
                value={filters.checkOut}
                onChange={(e) => update("checkOut", e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-ink-900 outline-none"
              />
            </Field>

            <Field label="Guests">
              <select
                value={filters.guests}
                onChange={(e) => update("guests", e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-ink-900 outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                  <option key={n} value={n}>{n} guest{n > 1 ? "s" : ""}</option>
                ))}
              </select>
            </Field>
          </div>

          {filters.checkIn && !filters.checkOut && (
            <p className="mt-3 text-xs text-amber-700">
              Pick a check-out date to see live availability.
            </p>
          )}
        </div>

        {/* --- Refinements --- */}
        <div className="mb-10 flex flex-wrap items-center gap-2">
          {STAR_OPTIONS.map((s) => (
            <Chip
              key={s}
              active={filters.stars === String(s)}
              onClick={() => update("stars", filters.stars === String(s) ? "" : String(s))}
            >
              {s} star
            </Chip>
          ))}
          <Chip active={filters.pureVeg} onClick={() => update("pureVeg", !filters.pureVeg)}>
            Pure veg
          </Chip>
          <Chip
            active={filters.walkToTemple}
            onClick={() => update("walkToTemple", !filters.walkToTemple)}
          >
            Walk to temple
          </Chip>

          <div className="flex-1" />

          <select
            value={filters.sort}
            onChange={(e) => update("sort", e.target.value)}
            className="rounded-full border border-cream-200 bg-white px-4 py-2 text-xs font-semibold text-ink-900 outline-none"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1 rounded-full border border-cream-200 px-4 py-2 text-xs font-semibold text-ink-500 transition-colors hover:border-saffron-300 hover:text-saffron-600"
            >
              <HiX className="h-4 w-4" /> Clear
            </button>
          )}
        </div>

        <p className="mb-6 text-sm text-ink-500">
          <span className="font-semibold text-ink-900">{hotels.length}</span>{" "}
          {hotels.length === 1 ? "stay" : "stays"}
          {datesReady && " available for your dates"}
          {filters.city && ` in ${filters.city}`}
        </p>

        {loading ? (
          <CardSkeleton count={6} />
        ) : hotels.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-300 bg-white p-16 text-center">
            <HiSearch className="mx-auto h-10 w-10 text-cream-300" />
            <p className="mt-4 font-heading text-xl font-bold text-ink-900">
              No stays match your search
            </p>
            <p className="mt-2 text-sm text-ink-500">
              {datesReady
                ? "Everything is booked for those dates. Try shifting them, or widen your filters."
                : "Try widening your filters, or clear them to see every property."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {hotels.map((h, i) => (
              <HotelCard key={h.slug} hotel={h} index={i} searchQuery={searchQuery} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

function Field({ label, children }) {
  return (
    <label className="block rounded-xl bg-cream-50 px-4 py-3">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
        active
          ? "border-saffron-500 bg-saffron-500 text-white"
          : "border-cream-200 bg-white text-ink-900 hover:border-saffron-300"
      }`}
    >
      {children}
    </button>
  );
}

export default Hotels;
