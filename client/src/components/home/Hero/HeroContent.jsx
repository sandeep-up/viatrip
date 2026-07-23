import { motion } from "framer-motion";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};

const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

/**
 * Hero copy block.
 * Heading uses clamp() so it scales smoothly from mobile to desktop without
 * abrupt breakpoint jumps that used to cause the accent word to overflow.
 */
function HeroContent({ eyebrow, headline, subtitle }) {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto flex max-w-3xl flex-col items-center text-center text-white"
    >
      <motion.p
        variants={item}
        className="text-[11px] font-semibold uppercase tracking-[0.42em] text-saffron-300 sm:text-xs"
      >
        {eyebrow}
      </motion.p>

      <motion.h1
        variants={item}
        className="mt-5 font-heading font-bold leading-[1.1] tracking-tight"
        style={{ fontSize: "clamp(2.25rem, 5.5vw + 0.5rem, 4.5rem)" }}
      >
        {headline.lead}{" "}
        <span className="bg-gradient-to-r from-saffron-300 via-gold-300 to-saffron-400 bg-clip-text text-transparent">
          {headline.accent}
        </span>
      </motion.h1>

      <motion.p
        variants={item}
        className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-cream-100/85 sm:mt-6 sm:text-base md:text-lg"
      >
        {subtitle}
      </motion.p>
    </motion.div>
  );
}

export default HeroContent;
