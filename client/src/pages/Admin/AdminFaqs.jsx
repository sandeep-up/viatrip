import { useEffect, useState } from "react";
import { HiPlus, HiOutlineTrash } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";

/**
 * Website Manager: create, edit and delete FAQ entries. Order controls the
 * sequence on the public site.
 */
function AdminFaqs() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ question: "", answer: "", order: 0 });

  const load = () => adminApi.listFaqs().then(setItems);

  useEffect(() => {
    load().catch((e) => setError(e.response?.data?.message || "Load failed"));
  }, []);

  const add = async () => {
    if (!draft.question || !draft.answer) { setError("Question and answer are required."); return; }
    setError("");
    try {
      await adminApi.createFaq({ ...draft, order: Number(draft.order) || 0 });
      setDraft({ question: "", answer: "", order: 0 });
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Add failed");
    }
  };

  const patch = async (id, changes) => {
    try {
      await adminApi.updateFaq(id, changes);
      setItems((its) => its.map((i) => (i._id === id ? { ...i, ...changes } : i)));
    } catch (e) {
      setError(e.response?.data?.message || "Update failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this FAQ?")) return;
    try {
      await adminApi.deleteFaq(id);
      setItems((its) => its.filter((i) => i._id !== id));
    } catch (e) {
      setError(e.response?.data?.message || "Delete failed");
    }
  };

  return (
    <>
      <AdminPageHeader title="FAQs" subtitle="Manage the questions shown on the homepage." />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {/* Add new */}
      <div className="mb-8 rounded-2xl border border-ink-900/10 bg-white p-6">
        <h2 className="mb-4 font-heading text-base font-bold text-ink-900">Add a new FAQ</h2>
        <div className="space-y-3">
          <input value={draft.question} onChange={(e) => setDraft({ ...draft, question: e.target.value })} placeholder="Question" className={inputClass} />
          <textarea rows={3} value={draft.answer} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} placeholder="Answer" className={`${inputClass} resize-y`} />
          <div className="flex items-center gap-3">
            <input type="number" value={draft.order} onChange={(e) => setDraft({ ...draft, order: e.target.value })} placeholder="Order" className={`${inputClass} w-28`} />
            <button type="button" onClick={add} className="inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600">
              <HiPlus className="h-4 w-4" /> Add FAQ
            </button>
          </div>
        </div>
      </div>

      {/* List */}
      {items === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">No FAQs yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((f) => (
            <li key={f._id} className="rounded-2xl border border-ink-900/10 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <input
                    defaultValue={f.question}
                    onBlur={(e) => e.target.value !== f.question && patch(f._id, { question: e.target.value })}
                    className={`${inputClass} font-semibold`}
                  />
                  <textarea
                    rows={2}
                    defaultValue={f.answer}
                    onBlur={(e) => e.target.value !== f.answer && patch(f._id, { answer: e.target.value })}
                    className={`${inputClass} resize-y`}
                  />
                </div>
                <button type="button" onClick={() => remove(f._id)} className="flex h-9 w-9 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50" aria-label="Delete">
                  <HiOutlineTrash className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-4 text-xs text-ink-500">
                <label className="flex items-center gap-2">
                  Order
                  <input
                    type="number"
                    defaultValue={f.order}
                    onBlur={(e) => Number(e.target.value) !== f.order && patch(f._id, { order: Number(e.target.value) })}
                    className={`${inputClass} w-20`}
                  />
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={f.isActive} onChange={(e) => patch(f._id, { isActive: e.target.checked })} />
                  Visible
                </label>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const inputClass =
  "w-full rounded-lg border border-ink-900/10 bg-cream-50 px-3 py-2 text-sm text-ink-900 outline-none focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

export default AdminFaqs;
