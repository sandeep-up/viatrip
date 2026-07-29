import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import SectionHeading from "../../components/ui/SectionHeading";
import Button from "../../components/ui/Button";

import { useSite } from "../../context/SiteContext";

function About() {
  // Manager-editable via Site Content, with built-in defaults as fallback.
  // Each list is defaulted separately so clearing one can't crash the page.
  const about = useSite().about || {};
  const story = about.story || [];
  const numbers = about.numbers || [];
  const values = about.values || [];
  const team = about.team || [];
  return (
    <>
      <PageHeader
        eyebrow={about.eyebrow}
        title={about.title}
        description={about.description}
        crumbs={[
          { label: "Home", to: "/" },
          { label: "About", to: "/about" },
        ]}
      />

      {/* Story */}
      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <SectionHeading align="left" eyebrow="Our Story" title="How ViaTrip began" />
            <div className="mt-6 space-y-5 text-base leading-relaxed text-ink-500">
              {story.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>

          <ul className="grid grid-cols-2 gap-4">
            {numbers.map((n) => (
              <li
                key={n.label}
                className="rounded-2xl border border-cream-200 bg-white p-6 text-center shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)]"
              >
                <p className="font-heading text-3xl font-bold text-saffron-600 md:text-4xl">
                  {n.value}
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-ink-500">
                  {n.label}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Values */}
      <Section tone="white">
        <SectionHeading
          eyebrow="What We Stand For"
          title="Values that shape every yatra"
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => (
            <div
              key={v.title}
              className="rounded-2xl border border-cream-200 bg-cream-50 p-6 transition-colors hover:border-saffron-200"
            >
              <h3 className="font-heading text-lg font-bold text-ink-900">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{v.body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Team */}
      <Section tone="cream">
        <SectionHeading eyebrow="The People" title="Meet the ViaTrip team" />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((t) => (
            <div
              key={t.name}
              className="rounded-3xl border border-cream-200 bg-white p-6 text-center shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)]"
            >
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 font-heading text-2xl font-bold text-white shadow-inner">
                {t.name.split(" ").map((w) => w[0]).join("")}
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-ink-900">
                {t.name}
              </h3>
              <p className="mt-1 text-sm text-ink-500">{t.role}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <Section tone="dark">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-heading text-3xl font-bold text-white sm:text-4xl">
            Ready to begin your yatra?
          </h2>
          <p className="mt-4 text-cream-100/80">
            Our advisors are a WhatsApp away. Tell us your dates and we'll craft
            the perfect pilgrimage for your family.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button to="/packages" variant="primary" size="lg">Explore packages</Button>
            <Button to="/contact"  variant="invert"  size="lg">Talk to us</Button>
          </div>
        </div>
      </Section>
    </>
  );
}

export default About;
