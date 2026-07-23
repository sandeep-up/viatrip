import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlineLocationMarker, HiOutlineClock, HiStar, HiArrowRight } from "react-icons/hi";

import { formatINR } from "../../utils/format";

/**
 * Presentational card for a single destination. Reused by:
 *  - Home → Featured Destinations grid
 *  - /destinations index page
 */
function DestinationCard({ destination, index = 0 }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_-30px_rgba(89,42,12,0.35)] ring-1 ring-ink-900/5 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_-30px_rgba(89,42,12,0.45)]"
    >
      {/* Media */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={destination.image}
          alt={destination.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/20 to-transparent" />

        {/* Rating pill */}
        <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink-900 shadow-sm backdrop-blur">
          <HiStar className="h-4 w-4 text-gold-400" />
          {destination.rating}
        </div>

        {/* Overlay title */}
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="flex items-center gap-1 text-xs uppercase tracking-[0.28em] text-saffron-300">
            <HiOutlineLocationMarker className="h-4 w-4" /> {destination.state}
          </p>
          <h3 className="mt-1 font-heading text-2xl font-bold text-white sm:text-3xl">
            {destination.name}
          </h3>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm italic text-saffron-600">{destination.tagline}</p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-500">
          {destination.summary}
        </p>

        <div className="mt-5 flex items-center gap-4 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1">
            <HiOutlineClock className="h-4 w-4 text-saffron-500" />
            {destination.duration}
          </span>
          <span>·</span>
          <span>{destination.reviewCount.toLocaleString()} reviews</span>
        </div>

        <div className="mt-6 flex items-end justify-between border-t border-cream-200 pt-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-ink-500">
              Starting from
            </p>
            <p className="font-heading text-2xl font-bold text-ink-900">
              {formatINR(destination.startingFrom)}
              <span className="ml-1 text-xs font-normal text-ink-500">/ person</span>
            </p>
          </div>

          <Link
            to={`/destinations/${destination.slug}`}
            className="group/link inline-flex items-center gap-1 text-sm font-semibold text-saffron-600 transition-colors hover:text-saffron-700"
          >
            Explore
            <HiArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

export default DestinationCard;
