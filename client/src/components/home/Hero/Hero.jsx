import { useSite } from "../../../context/SiteContext";

import HeroContent from "./HeroContent";
import HeroButtons from "./HeroButtons";
import HeroSearch from "./HeroSearch";
import HeroStats from "./HeroStats";

function Hero() {
  const site = useSite();
  const hero = site.hero || {};
  const bg = hero.backgroundUrl;

  return (
    <section
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-cover bg-center bg-ink-900"
      style={bg ? { backgroundImage: `url(${bg})` } : undefined}
    >
      {/* Layered overlay — deeper at the top for navbar legibility, warm at the bottom. */}
      <div className="absolute inset-0 bg-gradient-to-b from-ink-900/80 via-ink-900/55 to-ink-900/85" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(38,22,10,0.55)_100%)]" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-10 px-5 pt-28 pb-14 text-center sm:gap-12 sm:px-8 sm:pt-32 md:gap-14 md:px-10 md:pt-36 md:pb-20">
        <HeroContent
          eyebrow={hero.eyebrow}
          headline={{ lead: hero.headlineLead, accent: hero.headlineAccent }}
          subtitle={hero.subtitle}
        />
        <HeroButtons primary={hero.primaryCta} secondary={hero.secondaryCta} />
        <HeroSearch
          options={{
            destinations: hero.searchDestinations || [],
            durations: hero.searchDurations || [],
          }}
        />
        <HeroStats stats={site.stats || []} />
      </div>
    </section>
  );
}

export default Hero;
