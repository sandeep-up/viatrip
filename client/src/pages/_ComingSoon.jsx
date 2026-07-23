/**
 * Shared placeholder for pages not yet built out.
 * Replace each stub with a real page as features land — this component is
 * temporary scaffolding, not a permanent part of the site.
 */
function ComingSoon({ title, note = "This page is being crafted with care." }) {
  return (
    <section className="flex min-h-[80vh] items-center justify-center px-6 pt-28">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.42em] text-saffron-500">
          Coming Soon
        </p>
        <h1 className="mt-4 font-heading text-4xl font-bold text-ink-900 md:text-6xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-ink-500">{note}</p>
      </div>
    </section>
  );
}

export default ComingSoon;
