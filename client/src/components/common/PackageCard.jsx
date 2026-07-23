import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { HiOutlineClock, HiStar, HiCheck } from "react-icons/hi";

import { formatINR } from "../../utils/format";
import Button from "../ui/Button";

function PackageCard({ pkg, index = 0 }) {
  const discountPct =
    pkg.originalPrice && pkg.originalPrice > pkg.price
      ? Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)
      : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_-30px_rgba(89,42,12,0.35)] ring-1 ring-ink-900/5 transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_70px_-30px_rgba(89,42,12,0.45)]"
    >
      {/* Media */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={pkg.image}
          alt={pkg.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-transparent to-transparent" />

        {/* Top badges row */}
        <div className="absolute inset-x-4 top-4 flex items-start justify-between">
          {pkg.badge ? (
            <span className="rounded-full bg-saffron-500 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white shadow">
              {pkg.badge}
            </span>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink-900 backdrop-blur">
            <HiStar className="h-4 w-4 text-gold-400" />
            {pkg.rating}
            <span className="text-ink-500">({pkg.reviewCount})</span>
          </div>
        </div>

        {/* Duration pill */}
        <div className="absolute bottom-4 left-4 inline-flex items-center gap-1 rounded-full bg-ink-900/70 px-3 py-1 text-xs font-medium text-white backdrop-blur">
          <HiOutlineClock className="h-4 w-4 text-saffron-300" /> {pkg.duration}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-heading text-xl font-bold text-ink-900 sm:text-2xl">
          {pkg.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-500">
          {pkg.summary}
        </p>

        <ul className="mt-4 space-y-2">
          {pkg.highlights.slice(0, 3).map((h) => (
            <li key={h} className="flex items-start gap-2 text-sm text-ink-500">
              <HiCheck className="mt-0.5 h-4 w-4 flex-none text-saffron-500" />
              <span>{h}</span>
            </li>
          ))}
        </ul>

        {/* Price + CTA — pinned to bottom */}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-cream-200 pt-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-ink-500">
              {pkg.priceOnRequest ? "Pricing" : "From"}
            </p>
            {pkg.priceOnRequest ? (
              <p className="font-heading text-xl font-bold text-ink-900">On Request</p>
            ) : (
              <div className="flex items-baseline gap-2">
                <p className="font-heading text-2xl font-bold text-ink-900">
                  {formatINR(pkg.price)}
                </p>
                {pkg.originalPrice && (
                  <p className="text-sm text-ink-500 line-through">
                    {formatINR(pkg.originalPrice)}
                  </p>
                )}
              </div>
            )}
            {discountPct && (
              <p className="mt-0.5 text-xs font-semibold text-saffron-600">
                Save {discountPct}%
              </p>
            )}
          </div>

          <Button
            to={`/packages/${pkg.slug}`}
            size="sm"
            variant="primary"
            className="!py-2.5 !px-5"
          >
            View Trip
          </Button>
        </div>
      </div>
    </motion.article>
  );
}

export default PackageCard;
