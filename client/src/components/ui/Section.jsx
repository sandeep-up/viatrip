import Container from "./Container";

/**
 * Vertical section wrapper — enforces consistent vertical rhythm and background
 * tones across the marketing page. `tone` picks a preset backdrop.
 */
const tones = {
  cream: "bg-cream-50",
  white: "bg-white",
  dark: "bg-ink-900 text-cream-100",
  gradient: "bg-gradient-to-b from-cream-50 to-white",
};

function Section({
  id,
  tone = "cream",
  className = "",
  containerClassName = "",
  children,
}) {
  return (
    <section
      id={id}
      className={`relative py-14 sm:py-16 md:py-20 lg:py-24 ${tones[tone] ?? tones.cream} ${className}`}
    >
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}

export default Section;
