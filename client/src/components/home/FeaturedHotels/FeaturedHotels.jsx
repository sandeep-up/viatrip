import { HiArrowRight } from "react-icons/hi";
import { Link } from "react-router-dom";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";
import Button from "../../ui/Button";
import HotelCard from "../../common/HotelCard";
import CardSkeleton from "../../common/CardSkeleton";

import useFetch from "../../../hooks/useFetch";
import { hotelsApi } from "../../../services/resourceService";
import { formatINR } from "../../../utils/format";

/**
 * "Stays near the temples" — featured hotels plus a city strip that deep-links
 * into the filtered hotel search. Renders nothing until hotels exist, so a
 * fresh install doesn't show an empty band on the homepage.
 */
function FeaturedHotels() {
  const { data, loading } = useFetch(() => hotelsApi.list({ featured: "true", limit: 3 }), []);
  const { data: fallback } = useFetch(() => hotelsApi.list({ limit: 3 }), []);
  const { data: cityData } = useFetch(() => hotelsApi.cities(), []);

  const featured = data?.items || [];
  const hotels = featured.length > 0 ? featured : fallback?.items || [];
  const cities = cityData || [];

  if (!loading && hotels.length === 0) return null;

  return (
    <Section id="hotels" tone="cream">
      <SectionHeading
        eyebrow="Where You'll Stay"
        title="Verified stays near the temples"
        description="Every property is visited by our team before it goes on the site — pure-veg kitchens, walking distance to the ghats, and staff who understand a 4 AM darshan start."
      />

      {loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {hotels.map((h, i) => (
            <HotelCard key={h.slug} hotel={h} index={i} />
          ))}
        </div>
      )}

      {/* City shortcuts — the "hotels in <city>" entry point. */}
      {cities.length > 0 && (
        <div className="mt-12">
          <p className="mb-4 text-center text-[10px] font-semibold uppercase tracking-widest text-ink-500">
            Browse by city
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {cities.map((c) => (
              <Link
                key={c.city}
                to={`/hotels?city=${encodeURIComponent(c.city)}`}
                className="group rounded-2xl border border-cream-200 bg-white px-5 py-3 text-center transition-colors hover:border-saffron-300"
              >
                <p className="font-heading text-sm font-bold text-ink-900 group-hover:text-saffron-600">
                  {c.city}
                </p>
                <p className="text-[10px] text-ink-500">
                  {c.count} stay{c.count === 1 ? "" : "s"} · from {formatINR(c.fromPrice)}
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <Button to="/hotels" variant="primary" size="lg">
          Explore all stays
          <HiArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Section>
  );
}

export default FeaturedHotels;
