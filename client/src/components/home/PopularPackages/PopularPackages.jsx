import { HiArrowRight } from "react-icons/hi";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";
import Button from "../../ui/Button";
import PackageCard from "../../common/PackageCard";
import CardSkeleton from "../../common/CardSkeleton";

import useFetch from "../../../hooks/useFetch";
import { packagesApi } from "../../../services/resourceService";

/**
 * "Popular Tour Packages" — fetches featured packages from the API, falling
 * back to the most popular ones if none are flagged featured.
 */
function PopularPackages() {
  const { data, loading } = useFetch(
    () => packagesApi.list({ featured: "true", limit: 6 }),
    []
  );
  const { data: allData } = useFetch(() => packagesApi.list({ limit: 6 }), []);

  const featured = data?.items || [];
  const packages = featured.length > 0 ? featured : allData?.items || [];

  if (!loading && packages.length === 0) return null;

  return (
    <Section id="packages" tone="white">
      <SectionHeading
        eyebrow="Popular Packages"
        title="Curated pilgrimage journeys, ready to book"
        description="Every trip is designed by our in-house pandits and travel curators — thoughtful stays, VIP darshan support and no hidden costs."
      />

      {loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 lg:gap-8">
          {packages.map((pkg, i) => (
            <PackageCard key={pkg.slug} pkg={pkg} index={i} />
          ))}
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <Button to="/packages" variant="primary" size="lg">
          Explore all packages
          <HiArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Section>
  );
}

export default PopularPackages;
