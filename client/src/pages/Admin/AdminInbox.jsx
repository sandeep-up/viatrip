import { useEffect, useState } from "react";
import { HiOutlineMail, HiCheck } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";

function AdminInbox() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi.listContacts().then(setItems).catch((err) =>
      setError(err.response?.data?.message || "Failed to load messages")
    );
  }, []);

  const markHandled = async (id) => {
    try {
      await adminApi.markContact(id);
      setItems((rs) => rs.map((r) => (r._id === id ? { ...r, handled: true } : r)));
    } catch (err) {
      setError(err.response?.data?.message || "Update failed");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Inbox"
        subtitle="Every contact-form submission from the public site."
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}
      {items === null && !error && <p className="text-ink-500">Loading…</p>}
      {items && items.length === 0 && (
        <p className="text-ink-500">The inbox is empty. Nice, calm mornings!</p>
      )}

      {items && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((m) => (
            <li
              key={m._id}
              className={`rounded-2xl border bg-white p-5 transition-colors ${
                m.handled
                  ? "border-cream-200 opacity-70"
                  : "border-saffron-200 shadow-[0_15px_40px_-30px_rgba(89,42,12,0.35)]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-heading text-base font-bold text-ink-900">{m.name}</p>
                  <p className="text-xs text-ink-500">
                    <HiOutlineMail className="mr-1 inline h-3 w-3 align-[-1px]" />
                    {m.email}
                    {m.phone && <> · {m.phone}</>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-ink-500">
                    {new Date(m.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                  {!m.handled && (
                    <button
                      type="button"
                      onClick={() => markHandled(m._id)}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white hover:bg-emerald-600"
                    >
                      <HiCheck className="h-3.5 w-3.5" /> Handled
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-500">
                {m.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default AdminInbox;
