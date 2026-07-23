import { motion } from "framer-motion";

/**
 * Consistent section headline: eyebrow → title → optional description.
 * `align` controls both text alignment and heading max-width.
 */
function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  invert = false,
  className = "",
}) {
  const alignClass =
    align === "center" ? "text-center mx-auto" : "text-left mx-0";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`max-w-2xl ${alignClass} ${className}`}
    >
      {eyebrow && (
        <p
          className={`text-[11px] font-semibold uppercase tracking-[0.42em] sm:text-xs ${
            invert ? "text-saffron-300" : "text-saffron-500"
          }`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={`mt-3 font-heading font-bold leading-[1.15] tracking-tight ${
          invert ? "text-white" : "text-ink-900"
        }`}
        style={{ fontSize: "clamp(1.75rem, 3.2vw + 0.6rem, 3rem)" }}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-sm leading-relaxed sm:text-base md:text-lg ${
            invert ? "text-cream-100/80" : "text-ink-500"
          }`}
        >
          {description}
        </p>
      )}
    </motion.div>
  );
}

export default SectionHeading;
