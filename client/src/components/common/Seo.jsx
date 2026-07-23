import site from "../../config/site";

/**
 * Per-page SEO metadata.
 *
 * React 19 hoists <title>, <meta> and <link> declared inside components
 * straight into <head> — no react-helmet dependency needed. Every top-level
 * page renders <Seo … /> once; layout components should NOT render it (they
 * mount on every route and would cause churn).
 *
 * `title` becomes "<title> · ViaTrip". Pass `titleOverride` to skip the suffix.
 */
function Seo({
  title,
  titleOverride,
  description,
  image,
  canonical,
  type = "website",
  keywords,
}) {
  const fullTitle = titleOverride
    ? titleOverride
    : title
    ? `${title} · ${site.name}`
    : `${site.name} — ${site.tagline}`;

  const desc = description || site.description;
  const url = canonical || (typeof window !== "undefined" ? window.location.href : undefined);

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      {keywords && <meta name="keywords" content={keywords} />}
      {url && <link rel="canonical" href={url} />}

      {/* Open Graph */}
      <meta property="og:site_name" content={site.name} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      {url && <meta property="og:url" content={url} />}
      {image && <meta property="og:image" content={image} />}

      {/* Twitter */}
      <meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      {image && <meta name="twitter:image" content={image} />}
    </>
  );
}

export default Seo;
