import { useEffect, useState } from "react";
import { HiPlus, HiOutlineTrash } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";

const EMPTY = { name: "", city: "", address: "", landmark: "", reportingTime: "", mapUrl: "" };

/**
 * Website Manager: manage the boarding points travellers can be picked up
 * from. Points are attached to packages and departures; archiving keeps
 * historical bookings intact.
 */
function AdminPickupPoints() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(EMPTY);

  const load = () => adminApi.listPickupPoints().then(setItems);

  useEffect(() => {
    load().catch((e) => setError(e.response?.data?.message || "Load failed"));
  }, []);

  const add = async () => {
    if (!draft.name.trim() || !draft.city.trim()) {
      setError("Name and city are required.");
      return;
    }
    setError("");
    try {
      // Drop empty optional strings so the URI validator doesn't reject "".
      const payload = Object.fromEntries(
        Object.entries(draft).filter(([, v]) => String(v).trim() !== "")
      );
      await adminApi.createPickupPoint(payload);
      setDraft(EMPTY);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Add failed");
    }
  };

  const patch = async (id, changes) => {
    try {
      await adminApi.updatePickupPoint(id, changes);
      setItems((its) => its.map((i) => (i._id === id ? { ...i, ...changes } : i)));
    } catch (e) {
      setError(e.response?.data?.message || "Update failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Archive this pickup point? Existing bookings keep it.")) return;
    try {
      await adminApi.deletePickupPoint(id);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Archive failed");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Pickup Points"
        subtitle="Boarding locations offered across packages and departures."
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {/* Add new */}
      <div className="mb-8 rounded-2xl border border-ink-900/10 bg-white p-6">
        <h2 className="mb-4 font-heading text-base font-bold text-ink-900">Add a pickup point</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Name (e.g. Varanasi Junction — Gate 1)" className={inputClass} />
          <input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="City" className={inputClass} />
          <input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} placeholder="Address" className={inputClass} />
          <input value={draft.landmark} onChange={(e) => setDraft({ ...draft, landmark: e.target.value })} placeholder="Landmark" className={inputClass} />
          <input value={draft.reportingTime} onChange={(e) => setDraft({ ...draft, reportingTime: e.target.value })} placeholder="Reporting time (e.g. 06:30 AM)" className={inputClass} />
          <input value={draft.mapUrl} onChange={(e) => setDraft({ ...draft, mapUrl: e.target.value })} placeholder="Google Maps URL" className={inputClass} />
        </div>
        <button type="button" onClick={add} className="mt-4 inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600">
          <HiPlus className="h-4 w-4" /> Add pickup point
        </button>
      </div>

      {/* List */}
      {items === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">
          No pickup points yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => (
            <li key={p._id} className={`rounded-2xl border border-ink-900/10 bg-white p-5 ${p.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input
                    defaultValue={p.name}
                    onBlur={(e) => e.target.value !== p.name && patch(p._id, { name: e.target.value })}
                    className={`${inputClass} font-semibold`}
                  />
                  <input
                    defaultValue={p.city}
                    onBlur={(e) => e.target.value !== p.city && patch(p._id, { city: e.target.value })}
                    className={inputClass}
                  />
                  <input
                    defaultValue={p.address}
                    onBlur={(e) => e.target.value !== p.address && patch(p._id, { address: e.target.value })}
                    placeholder="Address"
                    className={inputClass}
                  />
                  <input
                    defaultValue={p.reportingTime}
                    onBlur={(e) => e.target.value !== p.reportingTime && patch(p._id, { reportingTime: e.target.value })}
                    placeholder="Reporting time"
                    className={inputClass}
                  />
                </div>
                <button type="button" onClick={() => remove(p._id)} className="flex h-9 w-9 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50" aria-label="Archive">
                  <HiOutlineTrash className="h-4 w-4" />
                </button>
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs text-ink-500">
                <input type="checkbox" checked={p.isActive} onChange={(e) => patch(p._id, { isActive: e.target.checked })} />
                Active (bookable)
              </label>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const inputClass =
  "w-full rounded-lg border border-ink-900/10 bg-cream-50 px-3 py-2 text-sm text-ink-900 outline-none focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminPickupPoints;
