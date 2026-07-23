import { Navigate, useParams } from "react-router-dom";
import { HiOutlineCheckCircle, HiOutlineLightBulb, HiOutlineLocationMarker, HiOutlineCalendar, HiStar } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import SectionHeading from "../../components/ui/SectionHeading";
import PackageCard from "../../components/common/PackageCard";
import Button from "../../components/ui/Button";
import Seo from "../../components/common/Seo";

import useFetch from "../../hooks/useFetch";
import { destinationsApi } from "../../services/resourceService";

function DestinationDetail() {
  const { slug } = useParams();
  const { data: destination, loading, error } = useFetch(
    () => destinationsApi.bySlug(slug),
    [slug]
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-24 text-ink-500">
        Loading destination…
      </div>
    );
  }
  if (error || !destination) return <Navigate to="/destinations" replace />;

  const related = destination.relatedPackages || [];

  return (
    <>
      <Seo
        title={`${destination.name} — ${destination.tagline}`}
        description={destination.summary}
        image={destination.image}
        type="article"
      />
      <PageHeader
        eyebrow={destination.state}
        title={destination.name}
        description={destination.tagline}
        image={destination.image}
        crumbs={[
          { label: "Home", to: "/" },
          { label: "Destinations", to: "/destinations" },
          { label: destination.name, to: `/destinations/${slug}` },
        ]}
      />

      {/* Intro + quick facts */}
      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <div>
            <SectionHeading
              align="left"
              eyebrow="About"
              title={`Discover ${destination.name}`}
            />
            <div className="mt-6 space-y-5 text-base leading-relaxed text-ink-500">
              {destination.intro.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>

          <aside className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_20px_50px_-30px_rgba(89,42,12,0.35)]">
            <h3 className="font-heading text-lg font-bold text-ink-900">Quick facts</h3>
            <ul className="mt-5 space-y-4 text-sm">
              <li className="flex gap-3">
                <HiOutlineCalendar className="mt-0.5 h-5 w-5 flex-none text-saffron-500" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Best time</p>
                  <p className="text-ink-900">{destination.bestTimeToVisit}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <HiOutlineLocationMarker className="mt-0.5 h-5 w-5 flex-none text-saffron-500" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Getting there</p>
                  <p className="text-ink-900">{destination.gettingThere}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <HiStar className="mt-0.5 h-5 w-5 flex-none text-gold-400" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Rated</p>
                  <p className="text-ink-900">
                    {destination.rating} ({destination.reviewCount.toLocaleString()} reviews)
                  </p>
                </div>
              </li>
            </ul>

            <Button
              to="/contact"
              variant="primary"
              size="md"
              className="mt-6 w-full"
            >
              Talk to a yatra advisor
            </Button>
          </aside>
        </div>
      </Section>

      {/* Places to visit */}
      <Section tone="white">
        <SectionHeading
          eyebrow="Places to Visit"
          title={`Landmarks around ${destination.name}`}
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {destination.placesToVisit.map((place) => (
            <div
              key={place.name}
              className="rounded-2xl border border-cream-200 bg-cream-50 p-5 transition-colors hover:border-saffron-200"
            >
              <h4 className="font-heading text-base font-bold text-ink-900">
                {place.name}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{place.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Temples */}
      <Section tone="cream">
        <SectionHeading
          eyebrow="Temple Information"
          title="Prominent temples & shrines"
        />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
          {destination.temples.map((t) => (
            <li
              key={t.name}
              className="flex items-start gap-4 rounded-2xl bg-white p-5 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] ring-1 ring-ink-900/5"
            >
              <span className="mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-full bg-saffron-500/10 text-saffron-600">
                <HiOutlineCheckCircle className="h-5 w-5" />
              </span>
              <div>
                <h4 className="font-heading text-base font-bold text-ink-900">{t.name}</h4>
                <p className="mt-1 text-sm leading-relaxed text-ink-500">{t.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {/* Related packages */}
      {related.length > 0 && (
        <Section tone="white">
          <SectionHeading
            eyebrow="Packages"
            title={`Ready-to-book yatras to ${destination.name}`}
          />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {related.map((pkg, i) => (
              <PackageCard key={pkg.slug} pkg={pkg} index={i} />
            ))}
          </div>
        </Section>
      )}

      {/* Map */}
      <Section tone="cream">
        <SectionHeading eyebrow="Location" title={`${destination.name} on the map`} />
        <div className="mt-10 overflow-hidden rounded-3xl border border-cream-200 shadow-[0_20px_60px_-30px_rgba(89,42,12,0.35)]">
          <iframe
            title={`Map of ${destination.name}`}
            src={destination.mapEmbedUrl}
            loading="lazy"
            className="aspect-[16/9] w-full"
            allowFullScreen
          />
        </div>
      </Section>

      {/* Tips */}
      <Section tone="dark">
        <SectionHeading
          eyebrow="Travel Wisdom"
          title="Tips from our yatra managers"
          invert
        />
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {destination.tips.map((tip) => (
            <li
              key={tip}
              className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm"
            >
              <HiOutlineLightBulb className="mt-0.5 h-5 w-5 flex-none text-saffron-300" />
              <p className="text-sm leading-relaxed text-cream-100/85">{tip}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export default DestinationDetail;
