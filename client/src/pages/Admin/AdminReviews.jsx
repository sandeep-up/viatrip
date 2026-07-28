import { useEffect, useState } from "react";
import { HiStar, HiCheck, HiX, HiOutlineTrash } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";

const filters = ["pending", "approved", "rejected", "all"];

const statusStyle = {
  pending:  "bg-amber-500/15 text-amber-700",
  approved: "bg-emerald-500/15 text-emerald-700",
  rejected: "bg-rose-500/15 text-rose-700",
};

/**
 * Website Manager: moderate customer reviews. Approve → visible on site +
 * counted toward the package's auto-calculated rating. Reject → hidden.
 * Feature → shown in the home "Testimonials" carousel.
 */
function AdminReviews() {
  const [status, setStatus] = useState("pending");
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = (s) => {
    setItems(null);
    adminApi
      .listReviews(s === "all" ? undefined : s)
      .then(setItems)
      .catch((e) => setError(e.response?.data?.message || "Load failed"));
  };

  useEffect(() => { load(status); }, [status]);

  const moderate = async (id, changes) => {
    try {
      await adminApi.moderateReview(id, changes);
      // Re-load so filtered lists stay accurate after a status change.
      load(status);
    } catch (e) {
      setError(e.response?.data?.message || "Update failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this review permanently?")) return;
    try {
      await adminApi.deleteReview(id);
      setItems((its) => its.filter((i) => i._id !== id));
    } catch (e) {
      setError(e.response?.data?.message || "Delete failed");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Reviews"
        subtitle="Approve reviews to publish them and update package ratings automatically."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setStatus(f)}
            className={`rounded-full border px-4 py-1.5 text-[11px] font-semibold uppercase tracking-widest transition-colors ${
              status === f
                ? "border-saffron-500 bg-saffron-500 text-white"
                : "border-ink-900/10 bg-white text-ink-500 hover:border-saffron-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {items === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">
          No {status === "all" ? "" : status} reviews.
        </p>
      ) : (
        <ul className="space-y-4">
          {items.map((r) => (
            <li key={r._id} className="rounded-2xl border border-ink-900/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-heading text-base font-bold text-ink-900">{r.title}</p>
                    <span className="flex items-center gap-0.5 text-gold-500">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <HiStar key={i} className="h-4 w-4" />
                      ))}
                    </span>
                  </div>
                  <p className="text-xs text-ink-500">
                    {r.authorName}
                    {r.authorCity && ` · ${r.authorCity}`}
                    {/* One queue for both kinds — label which is which. */}
                    {r.kind === "hotel"
                      ? r.hotel?.name && ` · 🏨 ${r.hotel.name}`
                      : r.package?.title && ` · ${r.package.title}`}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${statusStyle[r.status]}`}>
                  {r.status}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-ink-500">{r.body}</p>

              {r.images?.length > 0 && (
                <div className="mt-3 flex gap-2">
                  {r.images.map((src, i) => (
                    <img key={i} src={src} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-900/5 pt-4">
                {r.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => moderate(r._id, { status: "approved" })}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-emerald-600"
                  >
                    <HiCheck className="h-3.5 w-3.5" /> Approve
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button
                    type="button"
                    onClick={() => moderate(r._id, { status: "rejected" })}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-rose-700 hover:bg-rose-50"
                  >
                    <HiX className="h-3.5 w-3.5" /> Reject
                  </button>
                )}
                <label className="ml-2 flex items-center gap-2 text-xs text-ink-500">
                  <input
                    type="checkbox"
                    checked={Boolean(r.featured)}
                    onChange={(e) => moderate(r._id, { featured: e.target.checked })}
                  />
                  Feature in testimonials
                </label>
                <button
                  type="button"
                  onClick={() => remove(r._id)}
                  className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50"
                  aria-label="Delete"
                >
                  <HiOutlineTrash className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default AdminReviews;
