import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HiChevronDown } from "react-icons/hi";

import Section from "../../ui/Section";
import SectionHeading from "../../ui/SectionHeading";

import useFetch from "../../../hooks/useFetch";
import { faqApi } from "../../../services/resourceService";

function Faq() {
  const [open, setOpen] = useState(0);
  const { data, loading } = useFetch(() => faqApi.list(), []);
  const items = data || [];

  if (!loading && items.length === 0) return null;

  return (
    <Section id="faq" tone="cream">
      <SectionHeading
        eyebrow="Questions Answered"
        title="Everything you'd like to know"
        description="Common questions from first-time yatris. Can't find your answer? Our team is a WhatsApp away."
      />

      <div className="mx-auto mt-12 max-w-3xl">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((item, i) => {
              const isOpen = open === i;
              return (
                <li
                  key={item._id || item.question}
                  className={`overflow-hidden rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-saffron-300 bg-white shadow-[0_20px_50px_-30px_rgba(89,42,12,0.4)]"
                      : "border-cream-200 bg-white/70 hover:border-saffron-200 hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-7"
                  >
                    <span className="font-heading text-base font-semibold text-ink-900 sm:text-lg">
                      {item.question}
                    </span>
                    <HiChevronDown
                      className={`h-5 w-5 flex-none text-saffron-500 transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-6 text-sm leading-relaxed text-ink-500 sm:px-7 sm:text-base">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Section>
  );
}

export default Faq;
