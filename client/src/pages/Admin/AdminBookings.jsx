import { useEffect, useMemo, useState } from "react";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import DataTable from "../../components/admin/DataTable";

import { adminApi } from "../../services/adminService";
import { formatINR } from "../../utils/format";

const statusStyle = {
  pending_payment: "bg-amber-500/15 text-amber-700",
  confirmed:       "bg-emerald-500/15 text-emerald-700",
  completed:       "bg-saffron-500/15 text-saffron-700",
  cancelled:       "bg-rose-500/15 text-rose-700",
  refunded:        "bg-ink-900/10 text-ink-700",
};

const ALL_STATUSES = ["pending_payment", "confirmed", "completed", "cancelled", "refunded"];
const statusFilters = ["all", ...ALL_STATUSES];

function AdminBookings() {
  const [rows, setRows] = useState(null);
  const [guides, setGuides] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const load = () =>
    adminApi.listBookings().then(setRows).catch((err) =>
      setError(err.response?.data?.message || "Failed to load bookings")
    );

  useEffect(() => {
    load();
    // Guide directory for the assignment dropdown (empty if none approved yet).
    adminApi.listGuides().then(setGuides).catch(() => setGuides([]));
  }, []);

  const changeStatus = async (id, newStatus) => {
    try {
      await adminApi.setBookingStatus(id, newStatus);
      setRows((rs) => rs.map((r) => (r._id === id ? { ...r, status: newStatus } : r)));
    } catch (err) {
      setError(err.response?.data?.message || "Update failed");
    }
  };

  const changeGuide = async (id, guideId) => {
    try {
      const updated = await adminApi.assignGuide(id, guideId || null);
      setRows((rs) => rs.map((r) => (r._id === id ? { ...r, guide: updated.guide } : r)));
    } catch (err) {
      setError(err.response?.data?.message || "Assign failed");
    }
  };

  const filtered = useMemo(() => {
    if (!rows) return [];
    return rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        r.reference?.toLowerCase().includes(q) ||
        r.user?.name?.toLowerCase().includes(q) ||
        r.user?.email?.toLowerCase().includes(q) ||
        r.package?.title?.toLowerCase().includes(q)
      );
    });
  }, [rows, query, status]);

  return (
    <>
      <AdminPageHeader
        title="Bookings"
        subtitle="All bookings across every user and status."
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by ref, user, email, package…"
          className="w-full rounded-full border border-ink-900/10 bg-white px-5 py-2.5 text-sm outline-none focus:border-saffron-400 focus:ring-2 focus:ring-saffron-200 sm:max-w-md"
        />
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest transition-colors ${
                status === s
                  ? "border-saffron-500 bg-saffron-500 text-white"
                  : "border-ink-900/10 bg-white text-ink-500 hover:border-saffron-300"
              }`}
            >
              {s === "all" ? "All" : s.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <DataTable
        loading={rows === null && !error}
        rows={filtered}
        empty="No bookings match those filters."
        columns={[
          { key: "reference", header: "Ref", render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
          {
            key: "user",
            header: "User",
            render: (r) => (
              <div>
                <p className="font-medium text-ink-900">{r.user?.name ?? "—"}</p>
                <p className="text-xs text-ink-500">{r.user?.email}</p>
              </div>
            ),
          },
          { key: "package", header: "Package", render: (r) => r.package?.title ?? "—" },
          {
            key: "travel",
            header: "Travel",
            render: (r) => (
              <div className="whitespace-nowrap">
                <p>{new Date(r.travelDate).toLocaleDateString("en-IN")}</p>
                <p className="text-xs text-ink-500">{r.priceSnapshot?.passengers} pax</p>
              </div>
            ),
          },
          {
            key: "total",
            header: "Total",
            render: (r) => <span className="font-semibold text-ink-900">{formatINR(r.priceSnapshot?.total)}</span>,
          },
          {
            key: "status",
            header: "Status",
            render: (r) => (
              <select
                value={r.status}
                onChange={(e) => changeStatus(r._id, e.target.value)}
                className={`rounded-full border-none px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest outline-none ${statusStyle[r.status] || "bg-cream-100 text-ink-500"}`}
                title="Change booking status"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </select>
            ),
          },
          {
            key: "guide",
            header: "Guide",
            render: (r) => (
              <select
                value={r.guide?._id || r.guide || ""}
                onChange={(e) => changeGuide(r._id, e.target.value)}
                className="rounded-lg border border-ink-900/10 bg-cream-50 px-2 py-1 text-xs outline-none focus:border-saffron-400"
                title="Assign a tour guide"
              >
                <option value="">— Unassigned —</option>
                {guides.map((g) => (
                  <option key={g._id} value={g._id}>{g.name}</option>
                ))}
              </select>
            ),
          },
          {
            key: "createdAt",
            header: "Created",
            render: (r) => new Date(r.createdAt).toLocaleDateString("en-IN"),
          },
        ]}
      />
    </>
  );
}

export default AdminBookings;
