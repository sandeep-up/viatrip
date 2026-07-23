import { HiArrowRight } from "react-icons/hi";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";
import Button from "../../ui/Button";
import DestinationCard from "../../common/DestinationCard";
import CardSkeleton from "../../common/CardSkeleton";

import useFetch from "../../../hooks/useFetch";
import { destinationsApi } from "../../../services/resourceService";

/**
 * "Featured Destinations" — fetches the live destination catalog from the API.
 * Shows the first 6; the full list lives on /destinations.
 */
function FeaturedDestinations() {
  const { data, loading } = useFetch(() => destinationsApi.list(), []);
  const destinations = (data || []).slice(0, 6);

  // Hide the whole section if the catalog is empty (nothing to show).
  if (!loading && destinations.length === 0) return null;

  return (
    <Section id="destinations" tone="cream">
      <SectionHeading
        eyebrow="Sacred Destinations"
        title="Journey through India's most sacred cities"
        description="Handpicked pilgrimage destinations, each with its own rhythm of prayer, history and light. Choose your path and let us handle every detail."
      />

      {loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {destinations.map((destination, i) => (
            <DestinationCard key={destination.slug} destination={destination} index={i} />
          ))}
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <Button to="/destinations" variant="outline" size="lg">
          View all destinations
          <HiArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Section>
  );
}

export default FeaturedDestinations;
