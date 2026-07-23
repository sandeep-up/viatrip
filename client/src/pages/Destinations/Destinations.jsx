import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import DestinationCard from "../../components/common/DestinationCard";
import CardSkeleton from "../../components/common/CardSkeleton";
import Seo from "../../components/common/Seo";

import useFetch from "../../hooks/useFetch";
import { destinationsApi } from "../../services/resourceService";

function Destinations() {
  const { data, loading, error } = useFetch(() => destinationsApi.list(), []);
  const destinations = data || [];

  return (
    <>
      <Seo
        title="Sacred Destinations"
        description="Explore ViaTrip's sacred destinations across India — Varanasi, Ayodhya, Prayagraj, Mathura and Vrindavan."
      />
      <PageHeader
        eyebrow="Sacred Destinations"
        title="Where India whispers to the divine"
        description="From the ghats of Varanasi to the birthplace of Rama and the leelas of Krishna — every ViaTrip destination is chosen for its history, atmosphere and accessibility."
        crumbs={[
          { label: "Home", to: "/" },
          { label: "Destinations", to: "/destinations" },
        ]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        {loading ? (
          <CardSkeleton count={6} />
        ) : error ? (
          <p className="rounded-2xl bg-rose-500/10 p-6 text-center text-sm text-rose-700">{error}</p>
        ) : destinations.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-cream-300 bg-white p-16 text-center text-ink-500">
            No destinations published yet. Check back soon.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {destinations.map((d, i) => (
              <DestinationCard key={d.slug} destination={d} index={i} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

export default Destinations;
