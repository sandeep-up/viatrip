import { useEffect, useState } from "react";
import { HiCheck, HiX, HiOutlinePhone, HiOutlineIdentification, HiOutlineLocationMarker } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";

const filters = ["pending", "approved", "suspended", "more_info", "rejected", "all"];

const statusStyle = {
  pending:   "bg-amber-500/15 text-amber-700",
  approved:  "bg-emerald-500/15 text-emerald-700",
  rejected:  "bg-rose-500/15 text-rose-700",
  suspended: "bg-orange-500/15 text-orange-700",
  more_info: "bg-sky-500/15 text-sky-700",
};

/**
 * Admin-only: review guide applications (Aadhaar, phone, experience) and
 * approve → promotes the applicant to the `guide` role, or reject.
 */
function AdminGuides() {
  const [tab, setTab] = useState("pending");
  const [apps, setApps] = useState(null);
  const [error, setError] = useState("");

  const load = (status) => {
    setApps(null);
    adminApi
      .listGuideApplications(status === "all" ? undefined : status)
      .then(setApps)
      .catch((e) => setError(e.response?.data?.message || "Load failed"));
  };

  useEffect(() => { load(tab); }, [tab]);

  const review = async (id, action) => {
    let reason = "";
    if (action === "reject") {
      reason = prompt("Reason for rejection (optional):") || "";
    }
    try {
      await adminApi.reviewGuideApplication(id, action, reason);
      load(tab);
    } catch (e) {
      setError(e.response?.data?.message || "Action failed");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Guides"
        subtitle="Verify and approve tour-guide applications. Approving grants the guide role."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setTab(f)}
            className={`rounded-full border px-4 py-1.5 text-[11px] font-semibold uppercase tracking-widest transition-colors ${
              tab === f
                ? "border-saffron-500 bg-saffron-500 text-white"
                : "border-ink-900/10 bg-white text-ink-500 hover:border-saffron-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {apps === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : apps.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">
          No {tab === "all" ? "" : tab} applications.
        </p>
      ) : (
        <ul className="space-y-4">
          {apps.map((a) => (
            <li key={a._id} className="rounded-2xl border border-ink-900/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-4">
                  {a.photoUrl ? (
                    <img src={a.photoUrl} alt={a.fullName} className="h-16 w-16 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 font-heading font-bold text-white">
                      {a.fullName?.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                    </div>
                  )}
                  <div>
                    <p className="font-heading text-lg font-bold text-ink-900">{a.fullName}</p>
                    <p className="text-xs text-ink-500">{a.user?.email}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
                      <span className="inline-flex items-center gap-1"><HiOutlinePhone className="h-3.5 w-3.5" /> {a.phone}</span>
                      <span className="inline-flex items-center gap-1"><HiOutlineLocationMarker className="h-3.5 w-3.5" /> {a.city}</span>
                      <span className="inline-flex items-center gap-1"><HiOutlineIdentification className="h-3.5 w-3.5" /> Aadhaar: {a.aadhaarNumber}</span>
                      <span>{a.experienceYears} yr experience</span>
                    </div>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${statusStyle[a.status]}`}>
                  {a.status}
                </span>
              </div>

              {a.languages?.length > 0 && (
                <p className="mt-3 text-xs text-ink-500">
                  <span className="font-semibold">Languages:</span> {a.languages.join(", ")}
                </p>
              )}
              {a.bio && <p className="mt-2 text-sm leading-relaxed text-ink-500">{a.bio}</p>}

              {a.aadhaarImageUrl && (
                <a href={a.aadhaarImageUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block">
                  <img src={a.aadhaarImageUrl} alt="Aadhaar document" className="h-24 rounded-lg border border-ink-900/10 object-cover" />
                </a>
              )}

              {a.rejectionReason && (
                <p className="mt-3 rounded-lg bg-rose-500/10 p-2 text-xs text-rose-700">
                  Rejected: {a.rejectionReason}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-900/5 pt-4">
                {a.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => review(a._id, "approve")}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-emerald-600"
                  >
                    <HiCheck className="h-3.5 w-3.5" /> {a.status === "suspended" ? "Reinstate" : "Approve as guide"}
                  </button>
                )}
                {a.status === "approved" && (
                  <button
                    type="button"
                    onClick={() => review(a._id, "suspend")}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-amber-700 hover:bg-amber-50"
                  >
                    Suspend
                  </button>
                )}
                {!["rejected", "approved"].includes(a.status) && (
                  <button
                    type="button"
                    onClick={() => review(a._id, "reject")}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-300 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-rose-700 hover:bg-rose-50"
                  >
                    <HiX className="h-3.5 w-3.5" /> Reject
                  </button>
                )}
                {a.status !== "more_info" && a.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => review(a._id, "request_info")}
                    className="inline-flex items-center gap-1 rounded-full border border-ink-900/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-ink-700 hover:bg-cream-100"
                  >
                    Request docs
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default AdminGuides;
