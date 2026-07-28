import { Navigate, useParams, Link } from "react-router-dom";
import {
  HiOutlineClock,
  HiCheck,
  HiX,
  HiStar,
  HiOutlineOfficeBuilding,
  HiOutlineTruck,
  HiOutlineCake,
} from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Button from "../../components/ui/Button";
import Seo from "../../components/common/Seo";
import ReviewList from "../../components/reviews/ReviewList";
import { formatINR } from "../../utils/format";

import useFetch from "../../hooks/useFetch";
import { packagesApi, slotsApi, reviewsApi } from "../../services/resourceService";

function PackageDetail() {
  const { slug } = useParams();
  const { data: pkg, loading, error } = useFetch(() => packagesApi.bySlug(slug), [slug]);
  // Departures load independently — a package with none still renders fine.
  const { data: slots } = useFetch(() => slotsApi.forPackage(slug), [slug]);
  const departures = slots || [];
  const { data: reviews, loading: reviewsLoading } = useFetch(
    () => reviewsApi.forPackage(slug),
    [slug]
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center pt-24 text-ink-500">
        Loading yatra…
      </div>
    );
  }
  if (error || !pkg) return <Navigate to="/packages" replace />;

  // API returns `destinations` populated with {slug,name,state,heroImageUrl}.
  const relatedDests = (pkg.destinations || []).map((d) => ({
    ...d,
    image: d.heroImageUrl || d.image,
  }));

  const discountPct =
    pkg.originalPrice && !pkg.priceOnRequest
      ? Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)
      : null;

  return (
    <>
      <Seo
        title={pkg.title}
        description={pkg.summary}
        image={pkg.image}
        type="product"
      />
      <PageHeader
        eyebrow={pkg.duration}
        title={pkg.title}
        description={pkg.summary}
        image={pkg.image}
        crumbs={[
          { label: "Home", to: "/" },
          { label: "Packages", to: "/packages" },
          { label: pkg.title, to: `/packages/${slug}` },
        ]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr] lg:gap-14">
          {/* Left column — details */}
          <div className="space-y-14">
            {/* Highlights */}
            <div>
              <SectionTitle>Trip highlights</SectionTitle>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {pkg.highlights.map((h) => (
                  <li
                    key={h}
                    className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-cream-200"
                  >
                    <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-saffron-500/10 text-saffron-600">
                      <HiCheck className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-medium text-ink-900">{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Itinerary */}
            <div>
              <SectionTitle>Day-by-day itinerary</SectionTitle>
              <ol className="mt-6 space-y-4">
                {pkg.itinerary.map((d) => (
                  <li
                    key={d.day}
                    className="relative overflow-hidden rounded-2xl border border-cream-200 bg-white p-6"
                  >
                    <div className="flex items-start gap-5">
                      <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-saffron-500 font-heading text-sm font-bold text-white shadow-[0_10px_20px_-8px_rgba(231,120,23,0.5)]">
                        {String(d.day).padStart(2, "0")}
                      </div>
                      <div>
                        <h4 className="font-heading text-lg font-bold text-ink-900">
                          {d.title}
                        </h4>
                        <p className="mt-2 text-sm leading-relaxed text-ink-500">
                          {d.body}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Inclusions / Exclusions */}
            <div className="grid gap-6 md:grid-cols-2">
              <PillarCard title="Inclusions" items={pkg.inclusions} icon={<HiCheck className="h-4 w-4" />} tone="positive" />
              <PillarCard title="Exclusions" items={pkg.exclusions} icon={<HiX className="h-4 w-4" />} tone="negative" />
            </div>

            {/* Hotels / meals / transport */}
            <div className="grid gap-5 sm:grid-cols-3">
              <QuickInfo
                icon={<HiOutlineOfficeBuilding className="h-6 w-6" />}
                title="Stays"
                body={pkg.hotels.map((h) => `${h.name} (${h.stars}★)`).join(", ")}
              />
              <QuickInfo icon={<HiOutlineCake className="h-6 w-6" />} title="Meals" body={pkg.meals} />
              <QuickInfo icon={<HiOutlineTruck className="h-6 w-6" />} title="Transport" body={pkg.transportation} />
            </div>

            {/* Upcoming departures with live seat availability */}
            {departures.length > 0 && (
              <div>
                <SectionTitle>Upcoming departures</SectionTitle>
                <ul className="mt-6 space-y-3">
                  {departures.map((s) => (
                    <li
                      key={s._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cream-200 bg-white p-4 sm:p-5"
                    >
                      <div>
                        <p className="font-heading text-sm font-bold text-ink-900">
                          {new Date(s.date).toLocaleDateString("en-IN", {
                            weekday: "long", day: "numeric", month: "long", year: "numeric",
                          })}
                        </p>
                        <p className={`mt-0.5 text-xs font-semibold ${s.seatsAvailable <= 5 ? "text-rose-600" : "text-emerald-600"}`}>
                          {s.seatsAvailable <= 5
                            ? `Only ${s.seatsAvailable} seat${s.seatsAvailable === 1 ? "" : "s"} left`
                            : `${s.seatsAvailable} seats available`}
                        </p>
                      </div>
                      <Link
                        to={`/book/${pkg.slug}`}
                        className="rounded-full bg-saffron-500 px-5 py-2 text-xs font-semibold text-white hover:bg-saffron-600"
                      >
                        Book this date
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Pickup / boarding points */}
            {pkg.pickupPoints?.length > 0 && (
              <div>
                <SectionTitle>Pickup points</SectionTitle>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {pkg.pickupPoints.map((p) => (
                    <div key={p._id} className="rounded-2xl border border-cream-200 bg-white p-4">
                      <p className="text-sm font-semibold text-ink-900">{p.name}</p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {p.address || p.city}
                        {p.reportingTime ? ` · Report by ${p.reportingTime}` : ""}
                      </p>
                      {p.mapUrl && (
                        <a
                          href={p.mapUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="mt-1 inline-block text-xs font-semibold text-saffron-600 hover:underline"
                        >
                          View on map ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ReviewList reviews={reviews} loading={reviewsLoading} />

            {/* Cancellation policy */}
            {pkg.cancellationPolicy && (
              <div>
                <SectionTitle>Cancellation policy</SectionTitle>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-500">
                  {pkg.cancellationPolicy}
                </p>
              </div>
            )}

            {/* Related destinations */}
            {relatedDests.length > 0 && (
              <div>
                <SectionTitle>Destinations covered</SectionTitle>
                <div className="mt-6 flex flex-wrap gap-3">
                  {relatedDests.map((d) => (
                    <Link
                      key={d.slug}
                      to={`/destinations/${d.slug}`}
                      className="group inline-flex items-center gap-3 rounded-full border border-cream-200 bg-white py-2 pl-2 pr-5 transition-all hover:-translate-y-0.5 hover:border-saffron-300"
                    >
                      <img
                        src={d.image}
                        alt=""
                        className="h-9 w-9 rounded-full object-cover"
                      />
                      <span className="font-heading text-sm font-semibold text-ink-900 transition-colors group-hover:text-saffron-600">
                        {d.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right column — booking card */}
          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <div className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)]">
              <div className="bg-gradient-to-br from-saffron-500 to-saffron-600 px-6 py-5 text-white">
                <p className="text-[10px] font-semibold uppercase tracking-widest opacity-80">
                  {pkg.priceOnRequest ? "Pricing" : "Starting from"}
                </p>
                {pkg.priceOnRequest ? (
                  <span className="mt-1 block font-heading text-2xl font-bold">On Request</span>
                ) : (
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="font-heading text-3xl font-bold">
                      {formatINR(pkg.price)}
                    </span>
                    {pkg.originalPrice && (
                      <span className="text-sm text-white/70 line-through">
                        {formatINR(pkg.originalPrice)}
                      </span>
                    )}
                  </div>
                )}
                <p className="mt-1 text-xs text-white/80">
                  {pkg.priceOnRequest ? "Custom quote based on your itinerary" : "per person on twin sharing"}
                </p>
                {discountPct && !pkg.priceOnRequest && (
                  <span className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                    Save {discountPct}%
                  </span>
                )}
              </div>

              <div className="space-y-4 p-6">
                <QuickRow icon={<HiOutlineClock />} label="Duration" value={pkg.duration} />
                <QuickRow
                  icon={<HiStar className="text-gold-400" />}
                  label="Rating"
                  value={`${pkg.rating} (${pkg.reviewCount.toLocaleString()} reviews)`}
                />
                <QuickRow icon={<HiOutlineOfficeBuilding />} label="Stays" value={`${pkg.hotels.length} hotel${pkg.hotels.length > 1 ? "s" : ""}`} />

                {pkg.priceOnRequest ? (
                  <Button
                    to="/contact"
                    variant="primary"
                    size="lg"
                    className="w-full !py-4"
                  >
                    Request a Custom Quote
                  </Button>
                ) : (
                  <>
                    <Button
                      to={`/book/${pkg.slug}`}
                      variant="primary"
                      size="lg"
                      className="w-full !py-4"
                    >
                      Book This Yatra
                    </Button>
                    <Button
                      to="/contact"
                      variant="outline"
                      size="lg"
                      className="w-full !py-4"
                    >
                      Talk to an advisor
                    </Button>
                  </>
                )}

                <p className="text-center text-xs text-ink-500">
                  {pkg.priceOnRequest
                    ? "Our team replies with a detailed quote within 24 hours."
                    : "Free cancellation up to 15 days before departure."}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}

function SectionTitle({ children }) {
  return (
    <h2 className="font-heading text-2xl font-bold text-ink-900 md:text-3xl">
      {children}
    </h2>
  );
}

function PillarCard({ title, items, icon, tone }) {
  const iconClass =
    tone === "positive"
      ? "bg-emerald-500/10 text-emerald-600"
      : "bg-rose-500/10 text-rose-600";
  return (
    <div className="rounded-2xl border border-cream-200 bg-white p-6">
      <h3 className="font-heading text-lg font-bold text-ink-900">{title}</h3>
      <ul className="mt-4 space-y-3">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-3 text-sm text-ink-500">
            <span
              className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full ${iconClass}`}
            >
              {icon}
            </span>
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

function QuickInfo({ icon, title, body }) {
  return (
    <div className="rounded-2xl border border-cream-200 bg-white p-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-saffron-500/10 text-saffron-600">
        {icon}
      </div>
      <h4 className="mt-3 font-heading text-sm font-bold text-ink-900">{title}</h4>
      <p className="mt-1 text-xs leading-relaxed text-ink-500">{body}</p>
    </div>
  );
}

function QuickRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3 border-b border-cream-200 pb-3 last:border-b-0 last:pb-0">
      <span className="mt-0.5 flex h-6 w-6 items-center justify-center text-saffron-500">
        {icon}
      </span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          {label}
        </p>
        <p className="text-sm font-medium text-ink-900">{value}</p>
      </div>
    </div>
  );
}

export default PackageDetail;
