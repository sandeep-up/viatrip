import { useEffect, useState } from "react";
import { HiOutlineTrash, HiPlus } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import ImageUploader from "../../components/admin/ImageUploader";
import { adminApi } from "../../services/adminService";

/**
 * Website Manager: upload gallery images, set caption/album/order, delete.
 * Images upload to Cloudinary; only the URL is stored in MongoDB.
 */
function AdminGallery() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ imageUrl: "", caption: "", album: "General", order: 0 });

  const load = () => adminApi.listGallery().then(setItems);

  useEffect(() => {
    load().catch((e) => setError(e.response?.data?.message || "Load failed"));
  }, []);

  const add = async () => {
    if (!draft.imageUrl) { setError("Upload an image first."); return; }
    setError("");
    try {
      await adminApi.createGallery({ ...draft, order: Number(draft.order) || 0 });
      setDraft({ imageUrl: "", caption: "", album: "General", order: 0 });
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Add failed");
    }
  };

  const patch = async (id, changes) => {
    try {
      await adminApi.updateGallery(id, changes);
      setItems((its) => its.map((i) => (i._id === id ? { ...i, ...changes } : i)));
    } catch (e) {
      setError(e.response?.data?.message || "Update failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this image?")) return;
    try {
      await adminApi.deleteGallery(id);
      setItems((its) => its.filter((i) => i._id !== id));
    } catch (e) {
      setError(e.response?.data?.message || "Delete failed");
    }
  };

  return (
    <>
      <AdminPageHeader title="Gallery" subtitle="Upload and manage the images shown across the site." />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {/* Add new */}
      <div className="mb-8 rounded-2xl border border-ink-900/10 bg-white p-6">
        <h2 className="mb-4 font-heading text-base font-bold text-ink-900">Add a new image</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <ImageUploader label="Image" value={draft.imageUrl} onChange={(v) => setDraft({ ...draft, imageUrl: v })} />
          <div className="space-y-3">
            <input value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} placeholder="Caption" className={inputClass} />
            <div className="grid grid-cols-2 gap-3">
              <input value={draft.album} onChange={(e) => setDraft({ ...draft, album: e.target.value })} placeholder="Album" className={inputClass} />
              <input type="number" value={draft.order} onChange={(e) => setDraft({ ...draft, order: e.target.value })} placeholder="Order" className={inputClass} />
            </div>
            <button
              type="button"
              onClick={add}
              className="inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600"
            >
              <HiPlus className="h-4 w-4" /> Add to gallery
            </button>
          </div>
        </div>
      </div>

      {/* Grid */}
      {items === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">No images yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((img) => (
            <div key={img._id} className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white">
              <div className="relative aspect-square">
                <img src={img.imageUrl} alt={img.caption} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => remove(img._id)}
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-rose-600 shadow hover:bg-white"
                  aria-label="Delete"
                >
                  <HiOutlineTrash className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 p-3">
                <input
                  defaultValue={img.caption}
                  onBlur={(e) => e.target.value !== img.caption && patch(img._id, { caption: e.target.value })}
                  placeholder="Caption"
                  className={`${inputClass} text-xs`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    defaultValue={img.album}
                    onBlur={(e) => e.target.value !== img.album && patch(img._id, { album: e.target.value })}
                    placeholder="Album"
                    className={`${inputClass} text-xs`}
                  />
                  <input
                    type="number"
                    defaultValue={img.order}
                    onBlur={(e) => Number(e.target.value) !== img.order && patch(img._id, { order: Number(e.target.value) })}
                    placeholder="Order"
                    className={`${inputClass} text-xs`}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-ink-500">
                  <input
                    type="checkbox"
                    checked={img.isActive}
                    onChange={(e) => patch(img._id, { isActive: e.target.checked })}
                  />
                  Visible on site
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

const inputClass =
  "w-full rounded-lg border border-ink-900/10 bg-cream-50 px-3 py-2 text-sm text-ink-900 outline-none focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminGallery;
