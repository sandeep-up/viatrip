import { motion } from "framer-motion";
import { HiArrowRight } from "react-icons/hi";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";
import Button from "../../ui/Button";

import useFetch from "../../../hooks/useFetch";
import { galleryApi } from "../../../services/resourceService";

/**
 * Cycle spans so a flat list of gallery images still forms a rich mosaic.
 * Static class strings so Tailwind's JIT scanner includes them.
 */
const spanPattern = [
  "md:col-span-2 md:row-span-2",
  "md:col-span-1 md:row-span-1",
  "md:col-span-1 md:row-span-1",
  "md:col-span-1 md:row-span-2",
  "md:col-span-1 md:row-span-1",
  "md:col-span-2 md:row-span-1",
];

function Gallery() {
  const { data, loading } = useFetch(() => galleryApi.list(), []);
  const items = (data || []).slice(0, 6);

  if (!loading && items.length === 0) return null;

  return (
    <Section id="gallery" tone="white">
      <SectionHeading
        eyebrow="Moments in Motion"
        title="Whispers from our journeys"
        description="Ghats at dawn, aartis at dusk, and everything sacred in between — captured by our yatris and photographers."
      />

      {loading ? (
        <div className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-2xl bg-cream-200" />
          ))}
        </div>
      ) : (
        <div className="mt-14 grid auto-rows-[160px] grid-cols-2 gap-3 sm:auto-rows-[200px] md:auto-rows-[220px] md:grid-cols-3 md:gap-4 lg:auto-rows-[240px]">
          {items.map((tile, i) => (
            <motion.figure
              key={tile._id}
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className={`group relative overflow-hidden rounded-2xl ring-1 ring-ink-900/5 ${spanPattern[i % spanPattern.length]}`}
            >
              <img
                src={tile.imageUrl}
                alt={tile.caption || "Gallery image"}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              {tile.caption && (
                <figcaption className="absolute inset-x-0 bottom-0 translate-y-3 p-4 text-xs font-medium text-cream-50 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  {tile.caption}
                </figcaption>
              )}
            </motion.figure>
          ))}
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <Button to="/gallery" variant="outline" size="lg">
          View full gallery
          <HiArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Section>
  );
}

export default Gallery;
