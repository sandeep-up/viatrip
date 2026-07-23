import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HiChevronLeft, HiChevronRight, HiStar } from "react-icons/hi";
import { FaQuoteLeft } from "react-icons/fa";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";

import useFetch from "../../../hooks/useFetch";
import { reviewsApi } from "../../../services/resourceService";

/**
 * "Pilgrim Stories" — driven entirely by APPROVED customer reviews from the
 * backend (featured first). No hardcoded testimonials. If there are no
 * approved reviews yet, the section hides itself.
 */
function Testimonials() {
  const { data, loading } = useFetch(() => reviewsApi.featured(), []);
  const items = data || [];

  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (delta) => setIdx((i) => (i + delta + items.length) % items.length),
    [items.length]
  );

  useEffect(() => {
    if (paused || items.length === 0) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 6500);
    return () => clearInterval(t);
  }, [paused, items.length]);

  // Nothing to show yet (no approved reviews) or still loading → render nothing.
  if (loading || items.length === 0) return null;

  const active = items[Math.min(idx, items.length - 1)];

  return (
    <Section id="testimonials" tone="dark">
      <SectionHeading
        eyebrow="Pilgrim Stories"
        title="Trusted by families across India"
        description="Real yatris, real journeys. Here's what our pilgrims say after returning home."
        invert
      />

      <div
        className="relative mt-14"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur-sm sm:p-12">
          <FaQuoteLeft
            aria-hidden
            className="absolute right-8 top-8 h-12 w-12 text-saffron-500/25 sm:h-16 sm:w-16"
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={active._id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center gap-1 text-gold-300">
                {Array.from({ length: active.rating }).map((_, i) => (
                  <HiStar key={i} className="h-5 w-5" />
                ))}
              </div>

              <blockquote className="mt-5 text-lg leading-relaxed text-cream-50 sm:text-xl">
                “{active.body}”
              </blockquote>

              <div className="mt-8 flex items-center gap-4 border-t border-white/10 pt-6">
                {active.authorAvatarUrl ? (
                  <img
                    src={active.authorAvatarUrl}
                    alt={active.authorName}
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-saffron-400/60"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 font-heading text-sm font-bold text-white ring-2 ring-saffron-400/60">
                    {active.authorName?.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                  </span>
                )}
                <div>
                  <p className="font-heading text-base font-bold text-white">
                    {active.authorName}
                  </p>
                  <p className="text-xs text-cream-100/70">
                    {[active.authorCity, active.packageTitle].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Controls */}
        {items.length > 1 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              type="button"
              aria-label="Previous testimonial"
              onClick={() => go(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-saffron-400 hover:text-saffron-300"
            >
              <HiChevronLeft className="h-6 w-6" />
            </button>

            <div className="flex items-center gap-2">
              {items.map((t, i) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Show testimonial ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    i === idx ? "w-8 bg-saffron-400" : "w-2 bg-white/30 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              aria-label="Next testimonial"
              onClick={() => go(1)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-saffron-400 hover:text-saffron-300"
            >
              <HiChevronRight className="h-6 w-6" />
            </button>
          </div>
        )}
      </div>
    </Section>
  );
}

export default Testimonials;
