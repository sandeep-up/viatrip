import { useEffect, useState } from "react";
import { HiPencil, HiOutlineTrash, HiPlus, HiOutlineArrowLeft } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import DataTable from "../../components/admin/DataTable";
import ImageUploader from "../../components/admin/ImageUploader";
import JsonField from "../../components/admin/JsonField";

import { packagesApi, destinationsApi } from "../../services/resourceService";
import { adminApi } from "../../services/adminService";
import { formatINR } from "../../utils/format";

const emptyDraft = {
  slug: "",
  title: "",
  destinations: [],
  heroImageUrl: "",
  summary: "",
  highlights: [],
  duration: "",
  nights: 2,
  price: 0,
  originalPrice: 0,
  priceOnRequest: false,
  badge: "",
  inclusions: [],
  exclusions: [],
  itinerary: [],
  hotels: [],
  meals: "",
  transportation: "",
  pickupPoints: [],
  roomOptions: ["Standard", "Deluxe"],
  mealOptions: ["Sattvic (Pure Veg)", "Regular Veg"],
  cancellationPolicy: "",
  cancellationRules: [],
  isFeatured: false,
};

function AdminPackages() {
  const [rows, setRows] = useState(null);
  const [dests, setDests] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [editing, setEditing] = useState(null); // null | 'new' | pkg
  const [error, setError] = useState("");

  const load = () =>
    packagesApi.list({ limit: 50 }).then((res) => setRows(res?.items || []));

  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || "Load failed"));
    destinationsApi.list().then(setDests).catch(() => setDests([]));
    adminApi
      .listPickupPoints()
      .then((pts) => setPickups((pts || []).filter((p) => p.isActive)))
      .catch(() => setPickups([]));
  }, []);

  const startNew = () => setEditing({ mode: "new", draft: { ...emptyDraft } });

  // Fetch the FULL package (list rows don't include the `destinations` link),
  // so editing preserves — rather than wipes — which cities it belongs to.
  const startEdit = async (p) => {
    try {
      const full = await packagesApi.bySlug(p.slug);
      const toIds = (arr) => (arr || []).map((x) => (typeof x === "object" ? x._id : x));
      setEditing({
        mode: "edit",
        draft: {
          ...full,
          destinations: toIds(full.destinations),
          pickupPoints: toIds(full.pickupPoints),
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Could not load package for editing");
    }
  };

  const archive = async (p) => {
    if (!confirm(`Archive "${p.title}"?`)) return;
    try {
      await adminApi.archivePackage(p._id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Archive failed");
    }
  };

  if (editing) {
    return (
      <PackageForm
        editing={editing}
        destinations={dests}
        pickups={pickups}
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
        title="Packages"
        subtitle="Create, edit and archive pilgrimage packages."
        actions={
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.5)] hover:bg-saffron-600"
          >
            <HiPlus className="h-4 w-4" /> New package
          </button>
        }
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <DataTable
        loading={rows === null && !error}
        rows={rows || []}
        empty="No packages yet."
        columns={[
          {
            key: "title",
            header: "Package",
            render: (r) => (
              <div className="flex items-center gap-3">
                <img src={r.heroImageUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
                <div>
                  <p className="font-medium text-ink-900">{r.title}</p>
                  <p className="font-mono text-xs text-ink-500">{r.slug}</p>
                </div>
              </div>
            ),
          },
          { key: "duration", header: "Duration" },
          {
            key: "price",
            header: "Price",
            render: (r) => <span className="font-semibold text-ink-900">{formatINR(r.price)}</span>,
          },
          {
            key: "featured",
            header: "Featured",
            render: (r) => (
              <span className={`inline-block rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-widest ${
                r.isFeatured ? "bg-saffron-500/15 text-saffron-700" : "bg-cream-100 text-ink-500"
              }`}>
                {r.isFeatured ? "Yes" : "No"}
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
                  onClick={() => startEdit(r)}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-3 py-1.5 text-xs font-semibold text-ink-900 hover:border-saffron-300 hover:text-saffron-600"
                >
                  <HiPencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => archive(r)}
                  className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-3 py-1.5 text-xs font-semibold text-ink-900 hover:border-rose-300 hover:text-rose-700"
                >
                  <HiOutlineTrash className="h-3.5 w-3.5" /> Archive
                </button>
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

function PackageForm({ editing, destinations, pickups = [], onCancel, onSaved }) {
  const [draft, setDraft] = useState(editing.draft);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const patch = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const toggleDest = (id) => {
    const set = new Set(draft.destinations || []);
    set.has(id) ? set.delete(id) : set.add(id);
    patch("destinations", [...set]);
  };

  const togglePickup = (id) => {
    const set = new Set(draft.pickupPoints || []);
    set.has(id) ? set.delete(id) : set.add(id);
    patch("pickupPoints", [...set]);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      const payload = {
        ...draft,
        price: Number(draft.price),
        originalPrice: Number(draft.originalPrice) || undefined,
        nights: Number(draft.nights),
      };
      if (editing.mode === "new") await adminApi.createPackage(payload);
      else await adminApi.updatePackage(editing.draft._id, payload);
      await onSaved();
    } catch (err) {
      setError(err.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title={editing.mode === "new" ? "New package" : `Edit · ${editing.draft.title}`}
        subtitle="All fields sync to MongoDB on save."
        actions={
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-4 py-2 text-sm font-semibold text-ink-900 hover:border-saffron-300 hover:text-saffron-600"
          >
            <HiOutlineArrowLeft className="h-4 w-4" /> Back to list
          </button>
        }
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <TextField label="Title"    value={draft.title}    onChange={(v) => patch("title", v)} required />
          <TextField label="Slug"     value={draft.slug}     onChange={(v) => patch("slug", v.toLowerCase().replace(/\s+/g, "-"))} required />
          <TextField label="Duration (human)" value={draft.duration} onChange={(v) => patch("duration", v)} placeholder="3 Days · 2 Nights" />
          <div className="grid grid-cols-3 gap-3">
            <NumberField label="Nights"        value={draft.nights}        onChange={(v) => patch("nights", v)} />
            <NumberField label="Price (₹)"     value={draft.price}         onChange={(v) => patch("price", v)} />
            <NumberField label="Original (₹)"  value={draft.originalPrice} onChange={(v) => patch("originalPrice", v)} />
          </div>
          <TextField label="Badge" value={draft.badge} onChange={(v) => patch("badge", v)} placeholder="Bestseller, New, Popular" />

          <ImageUploader value={draft.heroImageUrl} onChange={(url) => patch("heroImageUrl", url)} />

          <TextareaField label="Summary" rows={3} value={draft.summary} onChange={(v) => patch("summary", v)} />
          <TextField label="Meals" value={draft.meals} onChange={(v) => patch("meals", v)} placeholder="Breakfast + Dinner" />
          <TextField label="Transportation" value={draft.transportation} onChange={(v) => patch("transportation", v)} />

          <label className="flex items-center gap-2 text-sm text-ink-900">
            <input
              type="checkbox"
              checked={Boolean(draft.isFeatured)}
              onChange={(e) => patch("isFeatured", e.target.checked)}
              className="h-4 w-4 rounded"
            />
            Featured on the home page
          </label>

          <label className="flex items-center gap-2 text-sm text-ink-900">
            <input
              type="checkbox"
              checked={Boolean(draft.priceOnRequest)}
              onChange={(e) => patch("priceOnRequest", e.target.checked)}
              className="h-4 w-4 rounded"
            />
            Customizable / price on request (hides fixed price, shows “Request a Quote”)
          </label>

          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-ink-500">Destinations covered</p>
            <div className="flex flex-wrap gap-2">
              {destinations.map((d) => {
                const active = draft.destinations?.includes(d._id);
                return (
                  <button
                    key={d._id}
                    type="button"
                    onClick={() => toggleDest(d._id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-saffron-500 bg-saffron-500 text-white"
                        : "border-ink-900/10 bg-white text-ink-900 hover:border-saffron-300"
                    }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <JsonField label="Highlights (string[])"        value={draft.highlights}  onChange={(v) => patch("highlights", v || [])} />
          <JsonField label="Inclusions (string[])"        value={draft.inclusions}  onChange={(v) => patch("inclusions", v || [])} />
          <JsonField label="Exclusions (string[])"        value={draft.exclusions}  onChange={(v) => patch("exclusions", v || [])} />
          <JsonField label="Itinerary ({day,title,body}[])" rows={10} value={draft.itinerary} onChange={(v) => patch("itinerary", v || [])} />
          <JsonField label="Hotels ({name,stars,city}[])"  rows={6}  value={draft.hotels}    onChange={(v) => patch("hotels", v || [])} />

          <JsonField label="Room options (string[])" rows={3} value={draft.roomOptions} onChange={(v) => patch("roomOptions", v || [])} />
          <JsonField label="Meal options (string[])" rows={3} value={draft.mealOptions} onChange={(v) => patch("mealOptions", v || [])} />

          <TextareaField
            label="Cancellation policy (shown on the package page)"
            rows={4}
            value={draft.cancellationPolicy}
            onChange={(v) => patch("cancellationPolicy", v)}
          />

          <JsonField
            label="Refund slabs ({daysBefore,deductionType,deductionValue,label}[]) — empty uses the site default"
            rows={8}
            value={draft.cancellationRules}
            onChange={(v) => patch("cancellationRules", v || [])}
          />

          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Pickup points offered
            </p>
            {pickups.length === 0 ? (
              <p className="text-xs text-ink-500">
                No pickup points yet — add them under Admin → Pickup Points.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {pickups.map((p) => {
                  const active = draft.pickupPoints?.includes(p._id);
                  return (
                    <button
                      key={p._id}
                      type="button"
                      onClick={() => togglePickup(p._id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-saffron-500 bg-saffron-500 text-white"
                          : "border-ink-900/10 bg-white text-ink-900 hover:border-saffron-300"
                      }`}
                    >
                      {p.name} · {p.city}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 flex justify-end gap-3 border-t border-ink-900/10 pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-ink-900/10 px-6 py-2.5 text-sm font-semibold text-ink-900 hover:border-saffron-300 hover:text-saffron-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-saffron-500 px-8 py-2.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.5)] hover:bg-saffron-600 disabled:opacity-60"
          >
            {saving ? "Saving…" : editing.mode === "new" ? "Create package" : "Save changes"}
          </button>
        </div>
      </form>
    </>
  );
}

// ---- Field helpers -------------------------------------------------------
function TextField({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</span>
      <input {...props} onChange={(e) => props.onChange(e.target.value)} className={inputClass} />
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
const inputClass =
  "w-full rounded-xl border border-ink-900/10 bg-cream-50 px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminPackages;
