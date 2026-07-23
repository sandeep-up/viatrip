import { useState } from "react";
import { HiOutlineCloudUpload, HiCheck } from "react-icons/hi";

import { adminApi } from "../../services/adminService";

/**
 * Drop-in image field for admin forms.
 * Uploads to Cloudinary (via /uploads/image) on file pick and reports back
 * the resulting URL through onChange.
 */
function ImageUploader({ value, onChange, label = "Hero image" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(""); setBusy(true);
    try {
      const { url } = await adminApi.uploadImage(file);
      onChange(url);
    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </p>
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-ink-900/15 bg-cream-50 p-3">
        {value ? (
          <img src={value} alt="" className="h-16 w-24 rounded-lg object-cover" />
        ) : (
          <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-white text-ink-500">
            <HiOutlineCloudUpload className="h-6 w-6" />
          </div>
        )}
        <label className="flex-1 cursor-pointer text-sm">
          <span className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 bg-white px-4 py-2 font-semibold text-ink-900 transition-colors hover:border-saffron-300 hover:text-saffron-600">
            {busy ? "Uploading…" : value ? <><HiCheck className="h-4 w-4" /> Replace</> : "Upload image"}
          </span>
          <input type="file" accept="image/*" onChange={pick} className="hidden" />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700"
          >
            Remove
          </button>
        )}
      </div>
      {value && (
        <p className="mt-1 truncate text-[10px] text-ink-500">{value}</p>
      )}
      {error && <p className="mt-1 text-xs text-rose-700">{error}</p>}
    </div>
  );
}

export default ImageUploader;
