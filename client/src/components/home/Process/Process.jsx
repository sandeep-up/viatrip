import { motion } from "framer-motion";
import {
  HiOutlineLocationMarker,
  HiOutlineCalendar,
  HiOutlineCreditCard,
  HiOutlineSparkles,
} from "react-icons/hi";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";

import { useSite } from "../../../context/SiteContext";

const iconMap = {
  compass: HiOutlineLocationMarker,
  calendar: HiOutlineCalendar,
  card: HiOutlineCreditCard,
  sparkle: HiOutlineSparkles,
};

function Process() {
  // Manager-editable via Site Content, with built-in defaults as fallback.
  const process = useSite().process || {};
  const steps = process.steps || [];
  return (
    <Section id="process" tone="cream">
      <SectionHeading
        eyebrow={process.eyebrow}
        title={process.title}
        description={process.description}
      />

      <div className="relative mt-16">
        {/* Dashed connector — desktop only */}
        <div
          aria-hidden
          className="absolute inset-x-8 top-8 hidden h-px lg:block"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to right, rgba(231,120,23,0.35) 0 6px, transparent 6px 14px)",
          }}
        />

        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((s, i) => {
            const Icon = iconMap[s.icon] ?? HiOutlineSparkles;
            return (
              <motion.li
                key={s.number}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: i * 0.09, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex flex-col items-center text-center"
              >
                <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-saffron-500 shadow-[0_15px_35px_-15px_rgba(89,42,12,0.5)] ring-4 ring-cream-50">
                  <Icon className="h-7 w-7" />
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-saffron-500 font-heading text-[10px] font-bold text-white">
                    {s.number}
                  </span>
                </div>
                <h3 className="mt-6 font-heading text-lg font-bold text-ink-900">
                  {s.title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500">
                  {s.body}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </Section>
  );
}

export default Process;
