import { Link } from "react-router-dom";
import { HiStar, HiLocationMarker, HiCheckCircle } from "react-icons/hi";

import { formatINR } from "../../utils/format";

/**
 * Hotel summary card for listing grids.
 *
 * `searchQuery` carries the active dates/guests through to the detail page so
 * the traveller doesn't have to re-enter them after clicking through.
 */
function HotelCard({ hotel, index = 0, searchQuery = "" }) {
  const nearestTemple = (hotel.nearby || []).find((n) => n.type === "temple");

  return (
    <article
      className="group overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] transition-shadow hover:shadow-[0_25px_50px_-25px_rgba(89,42,12,0.45)]"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <Link to={`/hotels/${hotel.slug}${searchQuery}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={hotel.image || hotel.heroImageUrl}
            alt={hotel.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {hotel.isFeatured && (
            <span className="absolute left-4 top-4 rounded-full bg-saffron-500 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
              Featured
            </span>
          )}
          {hotel.walkingDistanceToTemple && (
            <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              Walk to temple
            </span>
          )}
        </div>
      </Link>

      <div className="p-5">
        <div className="flex items-center gap-1.5 text-saffron-500">
          {Array.from({ length: hotel.starRating || 0 }).map((_, i) => (
            <HiStar key={i} className="h-3.5 w-3.5" />
          ))}
        </div>

        <h3 className="mt-2 font-heading text-lg font-bold text-ink-900">
          <Link to={`/hotels/${hotel.slug}${searchQuery}`} className="hover:text-saffron-600">
            {hotel.name}
          </Link>
        </h3>

        <p className="mt-1 flex items-center gap-1 text-xs text-ink-500">
          <HiLocationMarker className="h-3.5 w-3.5 shrink-0" />
          {hotel.city}, {hotel.state}
          {nearestTemple && <> · {nearestTemple.distanceKm} km from {nearestTemple.name}</>}
        </p>

        <p className="mt-3 line-clamp-2 text-sm text-ink-500">{hotel.summary}</p>

        {hotel.pureVegOnly && (
          <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <HiCheckCircle className="h-3.5 w-3.5" /> Pure veg kitchen
          </p>
        )}

        <div className="mt-4 flex items-end justify-between border-t border-cream-200 pt-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-ink-500">Starting from</p>
            <p className="font-heading text-lg font-bold text-ink-900">
              {formatINR(hotel.startingPrice)}
              <span className="text-xs font-normal text-ink-500"> / night</span>
            </p>
          </div>
          {hotel.reviewCount > 0 && (
            <p className="text-xs text-ink-500">
              <span className="font-bold text-ink-900">{hotel.rating.toFixed(1)}</span> ★ (
              {hotel.reviewCount})
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default HotelCard;
