import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiX } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import PackageCard from "../../components/common/PackageCard";
import CardSkeleton from "../../components/common/CardSkeleton";
import Seo from "../../components/common/Seo";

import useFetch from "../../hooks/useFetch";
import { packagesApi, destinationsApi } from "../../services/resourceService";

const durationBuckets = [
  { value: "2-3", label: "2 – 3 Days" },
  { value: "4-5", label: "4 – 5 Days" },
  { value: "6-8", label: "6 – 8 Days" },
  { value: "9+",  label: "9+ Days" },
];

function Packages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = {
    destination: searchParams.get("destination") ?? "",
    duration: searchParams.get("duration") ?? "",
  };
  const [filters, setFilters] = useState(initial);

  // Destinations for the filter dropdown.
  const { data: destData } = useFetch(() => destinationsApi.list(), []);
  const destinations = destData || [];

  // Packages fetched server-side with the active filters applied.
  const { data: pkgData, loading } = useFetch(
    () => packagesApi.list({
      ...(filters.destination ? { destination: filters.destination } : {}),
      ...(filters.duration ? { duration: filters.duration } : {}),
      limit: 50,
    }),
    [filters.destination, filters.duration]
  );
  const filtered = pkgData?.items || [];

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && params.set(k, v));
    setSearchParams(params, { replace: true });
  };

  const clear = () => {
    setFilters({ destination: "", duration: "" });
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasFilters = filters.destination || filters.duration;

  return (
    <>
      <Seo
        title="Pilgrimage Packages"
        description="Curated yatras across sacred India — bestsellers, VIP darshan trips and multi-city pilgrimages."
      />
      <PageHeader
        eyebrow="Pilgrimage Packages"
        title="Curated yatras across sacred India"
        description="Every package below is designed by our in-house pandits and travel curators. Filter by destination or duration to find the yatra that fits you."
        crumbs={[
          { label: "Home", to: "/" },
          { label: "Packages", to: "/packages" },
        ]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        {/* Filter bar */}
        <div className="mb-10 flex flex-col gap-3 rounded-2xl border border-cream-200 bg-white p-4 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] md:flex-row md:items-center">
          <FilterSelect
            label="Destination"
            value={filters.destination}
            onChange={(v) => updateFilter("destination", v)}
            options={[
              { value: "", label: "All destinations" },
              ...destinations.map((d) => ({ value: d.slug, label: d.name })),
            ]}
          />
          <FilterSelect
            label="Duration"
            value={filters.duration}
            onChange={(v) => updateFilter("duration", v)}
            options={[{ value: "", label: "Any length" }, ...durationBuckets]}
          />
          <div className="flex-1" />
          <p className="text-sm text-ink-500">
            <span className="font-semibold text-ink-900">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "package" : "packages"} available
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex items-center gap-1 rounded-full border border-cream-200 px-4 py-2 text-xs font-semibold text-ink-500 transition-colors hover:border-saffron-300 hover:text-saffron-600"
            >
              <HiX className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <CardSkeleton count={6} />
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-300 bg-white p-16 text-center">
            <p className="font-heading text-xl font-bold text-ink-900">
              No packages match those filters
            </p>
            <p className="mt-2 text-sm text-ink-500">
              Try widening your search or clear the filters to see all yatras.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {filtered.map((pkg, i) => (
              <PackageCard key={pkg.slug} pkg={pkg} index={i} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-3 rounded-xl bg-cream-50 px-4 py-3">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-sm font-medium text-ink-900 outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default Packages;
