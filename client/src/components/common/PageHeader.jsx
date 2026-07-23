import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { HiChevronRight } from "react-icons/hi";

import Container from "../ui/Container";

/**
 * Standard inner-page hero. Sits under the fixed navbar with matching
 * padding so it composes with the transparent → scrolled navbar behaviour.
 *
 * `image` (optional) turns it into a photo header with a warm overlay.
 * `crumbs` renders a semantic breadcrumb trail.
 */
function PageHeader({ eyebrow, title, description, image, crumbs = [] }) {
  const hasImage = Boolean(image);

  return (
    <section
      className={`relative overflow-hidden ${
        hasImage
          ? "min-h-[60vh] bg-cover bg-center pt-32 pb-16 md:pt-40 md:pb-24"
          : "bg-gradient-to-b from-cream-100 to-cream-50 pt-32 pb-16 md:pt-40 md:pb-20"
      }`}
      style={hasImage ? { backgroundImage: `url(${image})` } : undefined}
    >
      {hasImage && (
        <div className="absolute inset-0 bg-gradient-to-b from-ink-900/80 via-ink-900/60 to-ink-900/80" />
      )}

      <Container className="relative">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol
              className={`flex flex-wrap items-center gap-1 text-xs font-medium ${
                hasImage ? "text-cream-100/80" : "text-ink-500"
              }`}
            >
              {crumbs.map((c, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <li key={c.label} className="flex items-center gap-1">
                    {i > 0 && <HiChevronRight className="h-3.5 w-3.5 opacity-60" />}
                    {last ? (
                      <span className={hasImage ? "text-white" : "text-ink-900"}>
                        {c.label}
                      </span>
                    ) : (
                      <Link
                        to={c.to}
                        className="transition-colors hover:text-saffron-500"
                      >
                        {c.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-3xl"
        >
          {eyebrow && (
            <p
              className={`text-xs font-semibold uppercase tracking-[0.42em] ${
                hasImage ? "text-saffron-300" : "text-saffron-500"
              }`}
            >
              {eyebrow}
            </p>
          )}
          <h1
            className={`mt-3 font-heading text-4xl font-bold leading-tight sm:text-5xl md:text-6xl ${
              hasImage ? "text-white" : "text-ink-900"
            }`}
          >
            {title}
          </h1>
          {description && (
            <p
              className={`mt-5 max-w-2xl text-base leading-relaxed sm:text-lg ${
                hasImage ? "text-cream-100/85" : "text-ink-500"
              }`}
            >
              {description}
            </p>
          )}
        </motion.div>
      </Container>
    </section>
  );
}

export default PageHeader;
