import { Link } from "react-router-dom";
import { HiOutlineClock, HiStar, HiOutlineLocationMarker } from "react-icons/hi";

import { formatINR } from "../../utils/format";

/**
 * Compact package card for the chat. Every value shown here comes from the
 * database via the server — never from the model's text. Actions use the
 * site's existing routes, so booking goes through the normal flow (login,
 * departures, payment, availability checks).
 */
export function AssistantPackageCard({ pkg, onNavigate }) {
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-[0_12px_30px_-18px_rgba(89,42,12,0.45)] ring-1 ring-ink-900/5">
      <div className="relative aspect-[16/8] overflow-hidden bg-cream-100">
        {pkg.image && <img src={pkg.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/60 to-transparent" />
        {pkg.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-saffron-500 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white">
            {pkg.badge}
          </span>
        )}
        <span className="absolute bottom-2 left-3 inline-flex items-center gap-1 rounded-full bg-ink-900/70 px-2.5 py-0.5 text-[11px] text-white">
          <HiOutlineClock className="h-3.5 w-3.5 text-saffron-300" aria-hidden /> {pkg.duration}
        </span>
      </div>
      <div className="p-3.5">
        <h3 className="font-heading text-sm font-bold leading-snug text-ink-900">{pkg.title}</h3>
        {pkg.destinations?.length > 0 && (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-500">
            <HiOutlineLocationMarker className="h-3.5 w-3.5 flex-none text-saffron-500" aria-hidden />
            {pkg.destinations.join(" · ")}
          </p>
        )}
        <div className="mt-2 flex items-end justify-between gap-2">
          <div>
            {pkg.priceOnRequest || pkg.price == null ? (
              <p className="font-heading text-sm font-bold text-ink-900">Price on request</p>
            ) : (
              <p className="font-heading text-base font-bold text-ink-900">
                <span className="mr-1 text-[10px] font-normal uppercase tracking-[0.18em] text-ink-500">From</span>
                {formatINR(pkg.price)}
                {pkg.originalPrice > pkg.price && (
                  <span className="ml-1.5 text-xs font-normal text-ink-500 line-through">{formatINR(pkg.originalPrice)}</span>
                )}
              </p>
            )}
          </div>
          {pkg.reviewCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink-900">
              <HiStar className="h-3.5 w-3.5 text-gold-400" aria-hidden /> {pkg.rating}
              <span className="font-normal text-ink-500">({pkg.reviewCount})</span>
            </span>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <Link
            to={`/packages/${pkg.slug}`}
            onClick={onNavigate}
            className="flex-1 rounded-full border border-ink-900/15 px-3 py-2 text-center text-xs font-semibold text-ink-900 transition hover:border-saffron-500 hover:text-saffron-600"
          >
            View package
          </Link>
          <Link
            to={`/book/${pkg.slug}`}
            onClick={onNavigate}
            className="flex-1 rounded-full bg-saffron-500 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-saffron-600"
          >
            Book now
          </Link>
        </div>
      </div>
    </article>
  );
}

export function AssistantHotelCard({ hotel, onNavigate }) {
  return (
    <Link
      to={`/hotels/${hotel.slug}`}
      onClick={onNavigate}
      className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-ink-900/5 transition hover:ring-saffron-300"
    >
      <div className="h-14 w-16 flex-none overflow-hidden rounded-xl bg-cream-100">
        {hotel.image && <img src={hotel.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink-900">{hotel.name}</p>
        <p className="text-[11px] text-ink-500">
          {hotel.city} · {"★".repeat(Math.max(1, Math.min(5, hotel.starRating || 0)))}
        </p>
        {hotel.startingPrice ? (
          <p className="text-xs font-semibold text-ink-900">
            From {formatINR(hotel.startingPrice)} <span className="font-normal text-ink-500">/ night</span>
          </p>
        ) : null}
      </div>
      <span className="pr-1 text-xs font-semibold text-saffron-600">View</span>
    </Link>
  );
}

/** A suggested (not confirmed) day-by-day plan. */
export function ItineraryCard({ itinerary }) {
  return (
    <section className="rounded-2xl border border-gold-200 bg-gold-50/60 p-3.5" aria-label="Suggested itinerary">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">Suggested plan</p>
      <h3 className="mt-0.5 font-heading text-sm font-bold text-ink-900">{itinerary.title}</h3>
      {itinerary.summary && <p className="mt-1 text-xs text-ink-500">{itinerary.summary}</p>}
      <ol className="mt-3 space-y-3">
        {itinerary.days.map((d) => (
          <li key={d.day} className="relative border-l-2 border-saffron-200 pl-3">
            <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-saffron-500" aria-hidden />
            <p className="text-xs font-semibold text-ink-900">
              Day {d.day}
              {d.location ? ` · ${d.location}` : ""}
              {d.title ? ` — ${d.title}` : ""}
            </p>
            {d.activities?.length > 0 && (
              <ul className="mt-1 space-y-0.5 text-xs text-ink-500">
                {d.activities.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            )}
            {d.note && <p className="mt-1 text-[11px] italic text-ink-500/80">{d.note}</p>}
          </li>
        ))}
      </ol>
      <p className="mt-3 border-t border-gold-200 pt-2 text-[10px] leading-relaxed text-ink-500">
        This is a preliminary suggestion, not a confirmed ViaTrip package itinerary. Timings depend on temple schedules,
        crowds and travel conditions — our team can tailor and confirm it for you.
      </p>
    </section>
  );
}
