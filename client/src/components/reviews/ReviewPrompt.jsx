import { useEffect, useState } from "react";

import StarRating from "./StarRating";
import { reviewsApi } from "../../services/resourceService";

/**
 * "Leave a review" block for the dashboard.
 *
 * Driven by /reviews/reviewable, which returns completed bookings — tours and
 * stays — the traveller hasn't reviewed yet. Renders nothing when there's
 * nothing to review, so the dashboard stays quiet until it's earned.
 */
function ReviewPrompt() {
  const [pending, setPending] = useState([]);
  const [active, setActive] = useState(null); // the item being reviewed
  const [done, setDone] = useState([]);       // ids submitted this session

  const load = () =>
    reviewsApi
      .reviewable()
      .then((items) => setPending(items || []))
      .catch(() => setPending([]));

  useEffect(() => { load(); }, []);

  const visible = pending.filter((p) => !done.includes(p.booking));
  if (visible.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="font-heading text-xl font-bold text-ink-900">Share your experience</h2>
      <p className="mt-1 text-sm text-ink-500">
        Your review helps other pilgrims choose with confidence.
      </p>

      <ul className="mt-5 space-y-3">
        {visible.map((item) => (
          <li
            key={item.booking}
            className="overflow-hidden rounded-2xl border border-cream-200 bg-white"
          >
            <div className="flex items-center gap-4 p-4">
              {item.image && (
                <img src={item.image} alt="" className="h-14 w-20 rounded-xl object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-ink-900">{item.title}</p>
                <p className="text-[10px] uppercase tracking-widest text-ink-500">
                  {item.kind === "hotel" ? "Stay" : "Yatra"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActive(active === item.booking ? null : item.booking)}
                className="shrink-0 rounded-full bg-saffron-500 px-4 py-2 text-xs font-semibold text-white hover:bg-saffron-600"
              >
                {active === item.booking ? "Close" : "Write a review"}
              </button>
            </div>

            {active === item.booking && (
              <ReviewForm
                item={item}
                onDone={() => {
                  setDone((d) => [...d, item.booking]);
                  setActive(null);
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReviewForm({ item, onDone }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!title.trim() || !body.trim()) {
      setError("Please add both a headline and a few words.");
      return;
    }
    setError(""); setSaving(true);
    try {
      await reviewsApi.submit({
        // Exactly one of these is sent — the server picks the kind from it.
        ...(item.kind === "hotel"
          ? { hotelId: item.hotel._id }
          : { packageId: item.package._id }),
        rating,
        title: title.trim(),
        body: body.trim(),
        city: city.trim(),
      });
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit your review.");
      setSaving(false);
    }
  };

  return (
    <div className="border-t border-cream-200 bg-cream-50 p-5">
      <label className="block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Your rating
        </span>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </label>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Headline
        </span>
        <input
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sum it up in a line"
          className={inputClass}
        />
      </label>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Your review
        </span>
        <textarea
          rows={4}
          value={body}
          maxLength={2000}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What went well? What should the next traveller know?"
          className={`${inputClass} resize-y`}
        />
      </label>

      <label className="mt-3 block">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Your city (optional)
        </span>
        <input
          value={city}
          maxLength={60}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Mumbai"
          className={inputClass}
        />
      </label>

      {error && <p className="mt-3 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{error}</p>}

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[10px] text-ink-500">Reviews are checked by our team before going live.</p>
        <button
          type="button"
          onClick={submit}
          disabled={saving}
          className="shrink-0 rounded-full bg-saffron-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600 disabled:opacity-50"
        >
          {saving ? "Submitting…" : "Submit review"}
        </button>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-cream-200 bg-white px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors focus:border-saffron-400 focus:ring-2 focus:ring-saffron-200";

export default ReviewPrompt;
