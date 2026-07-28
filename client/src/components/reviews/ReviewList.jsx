import StarRating from "./StarRating";

/**
 * Public list of approved reviews, shared by package and hotel detail pages.
 * Renders nothing when there are no reviews — an empty "Reviews (0)" heading
 * reads worse than no section at all.
 */
function ReviewList({ reviews, loading, title = "What travellers say" }) {
  if (loading) return <p className="text-sm text-ink-500">Loading reviews…</p>;
  if (!reviews?.length) return null;

  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <section className="mt-12">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-ink-900">{title}</h2>
        <div className="flex items-center gap-2">
          <StarRating value={Math.round(avg)} size="sm" />
          <span className="text-sm text-ink-500">
            <strong className="text-ink-900">{avg.toFixed(1)}</strong> · {reviews.length} review
            {reviews.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {reviews.map((r) => (
          <li key={r._id} className="rounded-2xl border border-cream-200 bg-white p-5">
            <div className="flex items-center gap-3">
              {r.authorAvatarUrl ? (
                <img src={r.authorAvatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 text-xs font-bold text-white">
                  {r.authorName.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">{r.authorName}</p>
                <p className="text-[10px] text-ink-500">
                  {r.authorCity && `${r.authorCity} · `}
                  {new Date(r.createdAt).toLocaleDateString("en-IN", {
                    month: "short", year: "numeric",
                  })}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <StarRating value={r.rating} size="sm" />
            </div>

            <p className="mt-2 font-heading text-sm font-bold text-ink-900">{r.title}</p>
            <p className="mt-1 text-sm text-ink-500">{r.body}</p>

            {r.images?.length > 0 && (
              <div className="mt-3 flex gap-2">
                {r.images.slice(0, 3).map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    loading="lazy"
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default ReviewList;
