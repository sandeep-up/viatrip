/**
 * Lightweight loading placeholder matching the card grid footprint.
 * Used while API-backed sections fetch their data.
 */
function CardSkeleton({ count = 3 }) {
  return (
    <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-3xl bg-white ring-1 ring-ink-900/5"
        >
          <div className="aspect-[4/3] animate-pulse bg-cream-200" />
          <div className="space-y-3 p-6">
            <div className="h-4 w-1/3 animate-pulse rounded bg-cream-200" />
            <div className="h-6 w-3/4 animate-pulse rounded bg-cream-200" />
            <div className="h-4 w-full animate-pulse rounded bg-cream-100" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-cream-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default CardSkeleton;
