import { useEffect, useState } from "react";
import { HiPencil, HiOutlineTrash, HiPlus, HiOutlineArrowLeft } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import DataTable from "../../components/admin/DataTable";
import ImageUploader from "../../components/admin/ImageUploader";
import JsonField from "../../components/admin/JsonField";

import { adminApi } from "../../services/adminService";
import { formatINR } from "../../utils/format";

const emptyDraft = {
  slug: "",
  name: "",
  city: "",
  state: "",
  address: "",
  pincode: "",
  heroImageUrl: "",
  galleryImageUrls: [],
  summary: "",
  description: "",
  highlights: [],
  amenities: ["Free WiFi", "Power Backup", "24×7 Reception"],
  roomTypes: [],
  nearby: [],
  starRating: 3,
  pureVegOnly: false,
  sattvicFoodAvailable: false,
  templeShuttleAvailable: false,
  walkingDistanceToTemple: false,
  tags: [],
  checkInTime: "12:00 PM",
  checkOutTime: "11:00 AM",
  houseRules: [],
  cancellationPolicy: "",
  cancellationRules: [],
  isFeatured: false,
  isActive: true,
};

/**
 * Website Manager: hotels and their room inventory.
 *
 * Room `code` is the key the availability engine and every past booking use —
 * the form warns against editing it on a live property, since changing it
 * orphans that room's inventory history.
 */
function AdminHotels() {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null); // null | { mode, draft }
  const [error, setError] = useState("");

  const load = () => adminApi.listHotelsAdmin().then(setRows);

  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || "Load failed"));
  }, []);

  const archive = async (h) => {
    if (!confirm(`Archive "${h.name}"? Existing bookings are kept.`)) return;
    try {
      await adminApi.archiveHotel(h._id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Archive failed");
    }
  };

  if (editing) {
    return (
      <HotelForm
        editing={editing}
        onCancel={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await load();
        }}
      />
    );
  }

  return (
    <>
      <AdminPageHeader
        title="Hotels"
        subtitle="Properties, room types and nightly rates."
        actions={
          <button
            type="button"
            onClick={() => setEditing({ mode: "new", draft: { ...emptyDraft } })}
            className="inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.5)] hover:bg-saffron-600"
          >
            <HiPlus className="h-4 w-4" /> New hotel
          </button>
        }
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <DataTable
        loading={rows === null && !error}
        rows={rows || []}
        empty="No hotels yet."
        columns={[
          {
            key: "name",
            header: "Hotel",
            render: (r) => (
              <div className="flex items-center gap-3">
                <img src={r.heroImageUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
                <div>
                  <p className="font-medium text-ink-900">{r.name}</p>
                  <p className="font-mono text-xs text-ink-500">{r.slug}</p>
                </div>
              </div>
            ),
          },
          { key: "city", header: "City", render: (r) => `${r.city}, ${r.state}` },
          { key: "starRating", header: "Stars", render: (r) => "★".repeat(r.starRating || 0) },
          {
            key: "rooms",
            header: "Rooms",
            render: (r) => (
              <span className="text-ink-500">
                {(r.roomTypes || []).length} type(s) ·{" "}
                {(r.roomTypes || []).reduce((n, x) => n + (x.totalRooms || 0), 0)} rooms
              </span>
            ),
          },
          {
            key: "startingPrice",
            header: "From",
            render: (r) => (
              <span className="font-semibold text-ink-900">{formatINR(r.startingPrice)}</span>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (r) => (
              <span
                className={`inline-block rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-widest ${
                  r.isActive ? "bg-emerald-500/15 text-emerald-700" : "bg-cream-100 text-ink-500"
                }`}
              >
                {r.isActive ? "Live" : "Archived"}
              </span>
            ),
          },
          {
            key: "actions",
            header: "",
            className: "text-right",
            render: (r) => (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ mode: "edit", draft: { ...emptyDraft, ...r } })}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-3 py-1.5 text-xs font-semibold text-ink-900 hover:border-saffron-300 hover:text-saffron-600"
                >
                  <HiPencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => archive(r)}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:border-rose-300"
                >
                  <HiOutlineTrash className="h-3.5 w-3.5" />
                </button>
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

function HotelForm({ editing, onCancel, onSaved }) {
  const [draft, setDraft] = useState(editing.draft);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const patch = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const save = async () => {
    setError(""); setSaving(true);
    try {
      if (editing.mode === "new") await adminApi.createHotel(draft);
      else await adminApi.updateHotel(draft._id, draft);
      await onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Save failed");
      setSaving(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={editing.mode === "new" ? "New hotel" : `Edit ${draft.name}`}
        subtitle="Property details, room inventory and policies."
        actions={
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-5 py-2.5 text-sm font-semibold text-ink-900 hover:border-saffron-300"
          >
            <HiOutlineArrowLeft className="h-4 w-4" /> Back
          </button>
        }
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <div className="space-y-6">
        <Card title="Basics">
          <Grid>
            <TextField label="Name" value={draft.name} onChange={(v) => patch("name", v)} />
            <TextField
              label="Slug (URL)"
              value={draft.slug}
              onChange={(v) => patch("slug", v.toLowerCase().replace(/\s+/g, "-"))}
            />
            <TextField label="City" value={draft.city} onChange={(v) => patch("city", v)} />
            <TextField label="State" value={draft.state} onChange={(v) => patch("state", v)} />
            <NumberField
              label="Star rating (1–5)"
              value={draft.starRating}
              onChange={(v) => patch("starRating", v)}
            />
            <TextField label="Pincode" value={draft.pincode} onChange={(v) => patch("pincode", v)} />
          </Grid>
          <TextField label="Address" value={draft.address} onChange={(v) => patch("address", v)} />
          <TextareaField label="Summary (card + meta description)" rows={2} value={draft.summary} onChange={(v) => patch("summary", v)} />
          <TextareaField label="Full description" rows={5} value={draft.description} onChange={(v) => patch("description", v)} />
        </Card>

        <Card title="Images">
          <ImageUploader label="Hero image" value={draft.heroImageUrl} onChange={(v) => patch("heroImageUrl", v)} />
          <JsonField label="Gallery image URLs (string[])" rows={5} value={draft.galleryImageUrls} onChange={(v) => patch("galleryImageUrls", v || [])} />
        </Card>

        <Card title="Rooms & rates">
          <p className="mb-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            <strong>`code` is permanent.</strong> Availability and past bookings are keyed to it —
            changing the code on a live hotel orphans that room's inventory. Add a new room type
            instead.
          </p>
          <JsonField
            label="Room types [{code, name, description, pricePerNight, totalRooms, maxOccupancy, bedType, sizeSqft, breakfastIncluded, amenities, imageUrl, isActive}]"
            rows={16}
            value={draft.roomTypes}
            onChange={(v) => patch("roomTypes", v || [])}
          />
        </Card>

        <Card title="Location & amenities">
          <JsonField label="Amenities (string[])" rows={5} value={draft.amenities} onChange={(v) => patch("amenities", v || [])} />
          <JsonField label="Nearby [{name, distanceKm, type: temple|ghat|station|airport|market|other}]" rows={8} value={draft.nearby} onChange={(v) => patch("nearby", v || [])} />
          <JsonField label="Highlights (string[])" rows={4} value={draft.highlights} onChange={(v) => patch("highlights", v || [])} />
          <JsonField label="Tags (string[])" rows={3} value={draft.tags} onChange={(v) => patch("tags", v || [])} />
        </Card>

        <Card title="Pilgrim options">
          <Toggle label="Pure veg kitchen only" checked={draft.pureVegOnly} onChange={(v) => patch("pureVegOnly", v)} />
          <Toggle label="Sattvic meals available" checked={draft.sattvicFoodAvailable} onChange={(v) => patch("sattvicFoodAvailable", v)} />
          <Toggle label="Temple shuttle available" checked={draft.templeShuttleAvailable} onChange={(v) => patch("templeShuttleAvailable", v)} />
          <Toggle label="Walking distance to temple" checked={draft.walkingDistanceToTemple} onChange={(v) => patch("walkingDistanceToTemple", v)} />
          <Toggle label="Featured on the hotels page" checked={draft.isFeatured} onChange={(v) => patch("isFeatured", v)} />
        </Card>

        <Card title="Policies">
          <Grid>
            <TextField label="Check-in time" value={draft.checkInTime} onChange={(v) => patch("checkInTime", v)} />
            <TextField label="Check-out time" value={draft.checkOutTime} onChange={(v) => patch("checkOutTime", v)} />
          </Grid>
          <TextareaField label="Cancellation policy (shown to guests)" rows={3} value={draft.cancellationPolicy} onChange={(v) => patch("cancellationPolicy", v)} />
          <JsonField label="Refund slabs [{daysBefore, deductionType, deductionValue, label}] — empty uses the site default" rows={8} value={draft.cancellationRules} onChange={(v) => patch("cancellationRules", v || [])} />
          <JsonField label="House rules (string[])" rows={4} value={draft.houseRules} onChange={(v) => patch("houseRules", v || [])} />
        </Card>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="rounded-full px-6 py-3 text-sm font-semibold text-ink-500 hover:text-ink-900">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-full bg-saffron-500 px-8 py-3 text-sm font-semibold text-white hover:bg-saffron-600 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save hotel"}
          </button>
        </div>
      </div>
    </>
  );
}

/* ---------- form primitives (match AdminPackages) ---------- */

function Card({ title, children }) {
  return (
    <section className="rounded-2xl border border-ink-900/10 bg-white p-6">
      <h2 className="mb-4 font-heading text-lg font-bold text-ink-900">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
function Grid({ children }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
function TextField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </label>
  );
}
function NumberField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <input
        type="number"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        className={inputClass}
      />
    </label>
  );
}
function TextareaField({ label, rows = 4, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <textarea rows={rows} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={`${inputClass} resize-y`} />
    </label>
  );
}
function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink-900">
      <input type="checkbox" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded" />
      {label}
    </label>
  );
}
const inputClass =
  "w-full rounded-xl border border-ink-900/10 bg-cream-50 px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminHotels;
