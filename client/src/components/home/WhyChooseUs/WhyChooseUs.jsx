import { motion } from "framer-motion";
import {
  HiOutlineOfficeBuilding,
  HiOutlineSparkles,
  HiOutlineShieldCheck,
  HiOutlineTruck,
  HiOutlineSupport,
  HiOutlineCurrencyRupee,
} from "react-icons/hi";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";

import { useSite } from "../../../context/SiteContext";

/**
 * String → icon map kept in one place so the CMS content can stay pure
 * data (serializable, backend-friendly).
 */
const iconMap = {
  temple: HiOutlineOfficeBuilding,
  pandit: HiOutlineSparkles,
  shield: HiOutlineShieldCheck,
  car: HiOutlineTruck,
  support: HiOutlineSupport,
  price: HiOutlineCurrencyRupee,
};

function WhyChooseUs() {
  // Manager-editable via Site Content; SiteContext supplies the built-in
  // defaults whenever a field hasn't been set in the dashboard.
  const whyChooseUs = useSite().whyChooseUs || {};
  const pillars = whyChooseUs.pillars || [];
  return (
    <Section id="why-viatrip" tone="gradient">
      <SectionHeading
        eyebrow={whyChooseUs.eyebrow}
        title={whyChooseUs.title}
        description={whyChooseUs.description}
      />

      <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {pillars.map((p, i) => {
          const Icon = iconMap[p.icon] ?? HiOutlineSparkles;
          return (
            <motion.li
              key={p.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="group relative overflow-hidden rounded-2xl border border-cream-200/80 bg-white p-7 transition-all duration-500 hover:-translate-y-1 hover:border-saffron-200 hover:shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)]"
            >
              <span
                aria-hidden
                className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-saffron-100 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-70"
              />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-500 ring-1 ring-saffron-100">
                <Icon className="h-7 w-7" />
              </div>
              <h3 className="relative mt-6 font-heading text-xl font-bold text-ink-900">
                {p.title}
              </h3>
              <p className="relative mt-3 text-sm leading-relaxed text-ink-500">
                {p.body}
              </p>
            </motion.li>
          );
        })}
      </ul>
    </Section>
  );
}

export default WhyChooseUs;
