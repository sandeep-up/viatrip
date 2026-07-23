import { useEffect, useState } from "react";
import { HiPencil, HiOutlineTrash, HiPlus, HiOutlineArrowLeft } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import DataTable from "../../components/admin/DataTable";
import ImageUploader from "../../components/admin/ImageUploader";
import JsonField from "../../components/admin/JsonField";

import { destinationsApi } from "../../services/resourceService";
import { adminApi } from "../../services/adminService";

const emptyDraft = {
  slug: "",
  name: "",
  state: "",
  tagline: "",
  summary: "",
  heroImageUrl: "",
  highlights: [],
  intro: [],
  placesToVisit: [],
  temples: [],
  mapEmbedUrl: "",
  bestTimeToVisit: "",
  gettingThere: "",
  tips: [],
  startingFromPrice: 0,
  typicalDuration: "",
  displayOrder: 0,
};

function AdminDestinations() {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = () => destinationsApi.list().then(setRows);

  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || "Load failed"));
  }, []);

  const archive = async (d) => {
    if (!confirm(`Archive "${d.name}"?`)) return;
    try {
      await adminApi.archiveDestination(d._id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Archive failed");
    }
  };

  if (editing) {
    return (
      <DestinationForm
        editing={editing}
        onCancel={() => setEditing(null)}
        onSaved={async () => { setEditing(null); await load(); }}
      />
    );
  }

  return (
    <>
      <AdminPageHeader
        title="Destinations"
        subtitle="The sacred-city catalog powering the entire site."
        actions={
          <button
            type="button"
            onClick={() => setEditing({ mode: "new", draft: { ...emptyDraft } })}
            className="inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.5)] hover:bg-saffron-600"
          >
            <HiPlus className="h-4 w-4" /> New destination
          </button>
        }
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <DataTable
        loading={rows === null && !error}
        rows={rows || []}
        empty="No destinations yet."
        columns={[
          {
            key: "name",
            header: "Destination",
            render: (r) => (
              <div className="flex items-center gap-3">
                <img src={r.heroImageUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
                <div>
                  <p className="font-medium text-ink-900">{r.name}</p>
                  <p className="text-xs text-ink-500">{r.state}</p>
                </div>
              </div>
            ),
          },
          { key: "slug", header: "Slug", render: (r) => <span className="font-mono text-xs">{r.slug}</span> },
          { key: "displayOrder", header: "Order" },
          { key: "typicalDuration", header: "Duration" },
          {
            key: "actions",
            header: "",
            className: "text-right",
            render: (r) => (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ mode: "edit", draft: { ...r } })}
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

function DestinationForm({ editing, onCancel, onSaved }) {
  const [draft, setDraft] = useState(editing.draft);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const patch = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      const payload = {
        ...draft,
        startingFromPrice: Number(draft.startingFromPrice),
        displayOrder: Number(draft.displayOrder) || 0,
      };
      if (editing.mode === "new") await adminApi.createDestination(payload);
      else await adminApi.updateDestination(editing.draft._id, payload);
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
        title={editing.mode === "new" ? "New destination" : `Edit · ${editing.draft.name}`}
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
          <TextField label="Name"    value={draft.name}    onChange={(v) => patch("name", v)} required />
          <TextField label="Slug"    value={draft.slug}    onChange={(v) => patch("slug", v.toLowerCase().replace(/\s+/g, "-"))} required />
          <TextField label="State"   value={draft.state}   onChange={(v) => patch("state", v)} required />
          <TextField label="Tagline" value={draft.tagline} onChange={(v) => patch("tagline", v)} required />
          <TextareaField label="Summary" rows={3} value={draft.summary} onChange={(v) => patch("summary", v)} />

          <ImageUploader value={draft.heroImageUrl} onChange={(url) => patch("heroImageUrl", url)} />

          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Starting price (₹)" value={draft.startingFromPrice} onChange={(v) => patch("startingFromPrice", v)} />
            <NumberField label="Display order" value={draft.displayOrder} onChange={(v) => patch("displayOrder", v)} />
          </div>
          <TextField label="Typical duration" value={draft.typicalDuration} onChange={(v) => patch("typicalDuration", v)} placeholder="3 Days · 2 Nights" />
          <TextField label="Best time to visit" value={draft.bestTimeToVisit} onChange={(v) => patch("bestTimeToVisit", v)} />
          <TextField label="Getting there" value={draft.gettingThere} onChange={(v) => patch("gettingThere", v)} />
          <TextField label="Map embed URL" value={draft.mapEmbedUrl} onChange={(v) => patch("mapEmbedUrl", v)} />
        </div>

        <div className="space-y-4">
          <JsonField label="Highlights (string[])"                  value={draft.highlights}    onChange={(v) => patch("highlights", v || [])} />
          <JsonField label="Intro paragraphs (string[])"             value={draft.intro}         onChange={(v) => patch("intro", v || [])} />
          <JsonField label="Places to visit ({name,body}[])" rows={8} value={draft.placesToVisit} onChange={(v) => patch("placesToVisit", v || [])} />
          <JsonField label="Temples ({name,note}[])" rows={6}         value={draft.temples}       onChange={(v) => patch("temples", v || [])} />
          <JsonField label="Tips (string[])"                          value={draft.tips}          onChange={(v) => patch("tips", v || [])} />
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
            {saving ? "Saving…" : editing.mode === "new" ? "Create destination" : "Save changes"}
          </button>
        </div>
      </form>
    </>
  );
}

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

export default AdminDestinations;
