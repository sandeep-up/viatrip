import Seo from "../../components/common/Seo";
import Hero from "../../components/home/Hero";
import FeaturedDestinations from "../../components/home/FeaturedDestinations";
import PopularPackages from "../../components/home/PopularPackages";
import FeaturedHotels from "../../components/home/FeaturedHotels";
import WhyChooseUs from "../../components/home/WhyChooseUs";
import Process from "../../components/home/Process";
import Testimonials from "../../components/home/Testimonials";
import Gallery from "../../components/home/Gallery";
import Faq from "../../components/home/Faq";
import Newsletter from "../../components/home/Newsletter";

function Home() {
  return (
    <>
      <Seo
        titleOverride="ViaTrip — Sacred Journeys Curated with Devotion"
        description="Premium pilgrimage tours across Varanasi, Ayodhya, Prayagraj, Mathura and Vrindavan. VIP darshan, in-house pandits, safe stays and transparent pricing."
        keywords="pilgrimage, yatra, Varanasi tour, Ayodhya Ram Mandir, Prayagraj, Mathura Vrindavan, spiritual tourism India"
      />
      <Hero />
      <FeaturedDestinations />
      <PopularPackages />
      <FeaturedHotels />
      <WhyChooseUs />
      <Process />
      <Testimonials />
      <Gallery />
      <Faq />
      <Newsletter />
    </>
  );
}

export default Home;
