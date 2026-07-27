import { useEffect, useState } from "react";
import { HiPlus, HiOutlineTrash } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";
import { formatINR } from "../../utils/format";

/**
 * Website Manager: schedule departures (dated, seat-limited slots) per package.
 *
 * Seats booked are system-managed — capacity can't be lowered below them, and a
 * departure with bookings can only be closed, never deleted.
 */
function AdminSlots() {
  const [packages, setPackages] = useState(null);
  const [packageId, setPackageId] = useState("");
  const [pickupPoints, setPickupPoints] = useState([]);
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ date: "", capacity: 20, priceOverride: "", pickupPoints: [] });

  // Load packages + pickup points once.
  useEffect(() => {
    adminApi
      .listPackages()
      .then((res) => {
        const list = res?.items || [];
        setPackages(list);
        if (list.length) setPackageId(list[0]._id);
      })
      .catch((e) => setError(e.response?.data?.message || "Could not load packages"));

    adminApi
      .listPickupPoints()
      .then((pts) => setPickupPoints((pts || []).filter((p) => p.isActive)))
      .catch(() => setPickupPoints([]));
  }, []);

  const loadSlots = (id) => adminApi.listSlots(id).then(setSlots);

  useEffect(() => {
    if (!packageId) return;
    setSlots(null);
    loadSlots(packageId).catch((e) => setError(e.response?.data?.message || "Could not load departures"));
  }, [packageId]);

  const add = async () => {
    if (!packageId || !draft.date) {
      setError("Pick a package and a departure date.");
      return;
    }
    setError("");
    try {
      await adminApi.createSlot({
        package: packageId,
        date: new Date(draft.date).toISOString(),
        capacity: Number(draft.capacity),
        priceOverride: String(draft.priceOverride).trim() === "" ? null : Number(draft.priceOverride),
        pickupPoints: draft.pickupPoints,
      });
      setDraft({ date: "", capacity: 20, priceOverride: "", pickupPoints: [] });
      await loadSlots(packageId);
    } catch (e) {
      setError(e.response?.data?.message || "Could not create departure");
    }
  };

  const patch = async (id, changes) => {
    setError("");
    try {
      const updated = await adminApi.updateSlot(id, changes);
      setSlots((ss) => ss.map((s) => (s._id === id ? { ...s, ...updated } : s)));
    } catch (e) {
      setError(e.response?.data?.message || "Update failed");
      await loadSlots(packageId); // resync after a rejected edit
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this departure?")) return;
    setError("");
    try {
      await adminApi.deleteSlot(id);
      setSlots((ss) => ss.filter((s) => s._id !== id));
    } catch (e) {
      setError(e.response?.data?.message || "Delete failed");
    }
  };

  const toggleDraftPickup = (id) =>
    setDraft((d) => ({
      ...d,
      pickupPoints: d.pickupPoints.includes(id)
        ? d.pickupPoints.filter((x) => x !== id)
        : [...d.pickupPoints, id],
    }));

  return (
    <>
      <AdminPageHeader title="Departures" subtitle="Dated, seat-limited departures for each package." />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {/* Package selector */}
      <div className="mb-6">
        <label className="block max-w-md">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">Package</span>
          <select value={packageId} onChange={(e) => setPackageId(e.target.value)} className={inputClass}>
            {packages === null ? (
              <option>Loading…</option>
            ) : packages.length === 0 ? (
              <option value="">No packages found</option>
            ) : (
              packages.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)
            )}
          </select>
        </label>
      </div>

      {/* Add departure */}
      <div className="mb-8 rounded-2xl border border-ink-900/10 bg-white p-6">
        <h2 className="mb-4 font-heading text-base font-bold text-ink-900">Schedule a departure</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Labelled label="Date">
            <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className={inputClass} />
          </Labelled>
          <Labelled label="Seats">
            <input type="number" min={1} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: e.target.value })} className={inputClass} />
          </Labelled>
          <Labelled label="Price override (₹)">
            <input type="number" min={0} value={draft.priceOverride} onChange={(e) => setDraft({ ...draft, priceOverride: e.target.value })} placeholder="Package price" className={inputClass} />
          </Labelled>
        </div>

        {pickupPoints.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Pickup points (leave empty to use the package's list)
            </p>
            <div className="flex flex-wrap gap-2">
              {pickupPoints.map((p) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => toggleDraftPickup(p._id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    draft.pickupPoints.includes(p._id)
                      ? "border-saffron-400 bg-saffron-500 text-white"
                      : "border-ink-900/10 bg-cream-50 text-ink-700 hover:border-saffron-300"
                  }`}
                >
                  {p.name} · {p.city}
                </button>
              ))}
            </div>
          </div>
        )}

        <button type="button" onClick={add} className="mt-4 inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600">
          <HiPlus className="h-4 w-4" /> Add departure
        </button>
      </div>

      {/* List */}
      {slots === null ? (
        <p className="text-ink-500">Loading departures…</p>
      ) : slots.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">
          No departures scheduled for this package yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {slots.map((s) => {
            const past = new Date(s.date) < new Date();
            return (
              <li key={s._id} className={`rounded-2xl border border-ink-900/10 bg-white p-5 ${past ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-heading text-sm font-bold text-ink-900">
                      {new Date(s.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {s.seatsBooked} booked · {s.seatsAvailable} available
                      {s.priceOverride != null && ` · ${formatINR(s.priceOverride)} per person`}
                      {s.isSoldOut && " · SOLD OUT"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 text-xs text-ink-500">
                      Seats
                      <input
                        type="number"
                        min={s.seatsBooked || 1}
                        defaultValue={s.capacity}
                        onBlur={(e) =>
                          Number(e.target.value) !== s.capacity && patch(s._id, { capacity: Number(e.target.value) })
                        }
                        className={`${inputClass} w-20`}
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-ink-500">
                      Status
                      <select
                        value={s.status}
                        onChange={(e) => patch(s._id, { status: e.target.value })}
                        className={`${inputClass} w-28`}
                      >
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => remove(s._id)}
                      disabled={s.seatsBooked > 0}
                      title={s.seatsBooked > 0 ? "Has bookings — close it instead" : "Delete"}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                      aria-label="Delete"
                    >
                      <HiOutlineTrash className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Labelled({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-ink-900/10 bg-cream-50 px-3 py-2 text-sm text-ink-900 outline-none focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminSlots;
