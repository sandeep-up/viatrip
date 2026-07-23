import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiX, HiChevronLeft, HiChevronRight } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";

import useFetch from "../../hooks/useFetch";
import { galleryApi } from "../../services/resourceService";

/**
 * Full gallery — every image comes from the backend gallery collection,
 * managed by admins. Clicking a tile opens a lightbox.
 */
function GalleryPage() {
  const [active, setActive] = useState(null);
  const { data, loading } = useFetch(() => galleryApi.list(), []);

  const tiles = (data || []).map((g) => ({
    id: g._id,
    src: g.imageUrl,
    alt: g.caption || "Gallery image",
  }));

  return (
    <>
      <PageHeader
        eyebrow="Gallery"
        title="Frames from our sacred journeys"
        description="Aartis, ghats, temple lanes and quiet mornings — every image on this page comes from a real ViaTrip yatra."
        crumbs={[{ label: "Home", to: "/" }, { label: "Gallery", to: "/gallery" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-2xl bg-cream-200" />
            ))}
          </div>
        ) : tiles.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-cream-300 bg-white p-16 text-center text-ink-500">
            No gallery images yet. Check back soon.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tiles.map((tile, i) => (
              <motion.button
                key={tile.id}
                type="button"
                onClick={() => setActive(i)}
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.4, delay: (i % 8) * 0.04 }}
                className="group relative aspect-square overflow-hidden rounded-2xl ring-1 ring-ink-900/5 focus:outline-none focus:ring-2 focus:ring-saffron-400"
              >
                <img
                  src={tile.src}
                  alt={tile.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                <span className="absolute inset-x-0 bottom-0 translate-y-2 p-3 text-left text-xs font-medium text-cream-50 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  {tile.alt}
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </Section>

      {/* Lightbox */}
      <AnimatePresence>
        {active !== null && (
          <Lightbox
            tiles={tiles}
            index={active}
            onClose={() => setActive(null)}
            onIndex={setActive}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function Lightbox({ tiles, index, onClose, onIndex }) {
  const tile = tiles[index];
  const go = (delta) => onIndex((index + delta + tiles.length) % tiles.length);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-900/95 p-4 backdrop-blur"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white hover:border-saffron-400"
      >
        <HiX className="h-6 w-6" />
      </button>

      <button
        type="button"
        aria-label="Previous image"
        onClick={(e) => { e.stopPropagation(); go(-1); }}
        className="absolute left-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-white hover:border-saffron-400 sm:left-8"
      >
        <HiChevronLeft className="h-7 w-7" />
      </button>

      <motion.img
        key={tile.id}
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        src={tile.src}
        alt={tile.alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
      />

      <button
        type="button"
        aria-label="Next image"
        onClick={(e) => { e.stopPropagation(); go(1); }}
        className="absolute right-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 text-white hover:border-saffron-400 sm:right-8"
      >
        <HiChevronRight className="h-7 w-7" />
      </button>

      <p className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-1 text-xs text-white/80 backdrop-blur">
        {tile.alt}
      </p>
    </motion.div>
  );
}

export default GalleryPage;
