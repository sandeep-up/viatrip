import { useEffect, useState } from "react";
import { HiPlus, HiOutlineTrash } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";
import { formatINR } from "../../utils/format";

const EMPTY = {
  code: "",
  description: "",
  type: "percent",
  value: "",
  maxDiscount: "",
  minAmount: "",
  validTo: "",
  usageLimit: "",
  perUserLimit: "",
};

/**
 * Website Manager: create and manage discount codes applied at checkout.
 * Redemption counters are system-managed and shown read-only.
 */
function AdminCoupons() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(EMPTY);

  const load = () => adminApi.listCoupons().then(setItems);

  useEffect(() => {
    load().catch((e) => setError(e.response?.data?.message || "Load failed"));
  }, []);

  const add = async () => {
    if (!draft.code.trim() || draft.value === "") {
      setError("Code and value are required.");
      return;
    }
    setError("");
    try {
      // Blank optional numerics mean "no limit" → send null, not "".
      const num = (v) => (String(v).trim() === "" ? null : Number(v));
      await adminApi.createCoupon({
        code: draft.code.trim().toUpperCase(),
        description: draft.description,
        type: draft.type,
        value: Number(draft.value),
        maxDiscount: num(draft.maxDiscount),
        minAmount: num(draft.minAmount) ?? 0,
        validTo: draft.validTo ? new Date(draft.validTo).toISOString() : null,
        usageLimit: num(draft.usageLimit),
        perUserLimit: num(draft.perUserLimit),
      });
      setDraft(EMPTY);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Add failed");
    }
  };

  const patch = async (id, changes) => {
    try {
      await adminApi.updateCoupon(id, changes);
      setItems((its) => its.map((i) => (i._id === id ? { ...i, ...changes } : i)));
    } catch (e) {
      setError(e.response?.data?.message || "Update failed");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this coupon?")) return;
    try {
      await adminApi.deleteCoupon(id);
      setItems((its) => its.filter((i) => i._id !== id));
    } catch (e) {
      setError(e.response?.data?.message || "Delete failed");
    }
  };

  return (
    <>
      <AdminPageHeader title="Coupons" subtitle="Discount codes travellers can apply at checkout." />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      {/* Add new */}
      <div className="mb-8 rounded-2xl border border-ink-900/10 bg-white p-6">
        <h2 className="mb-4 font-heading text-base font-bold text-ink-900">Create a coupon</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Labelled label="Code">
            <input value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} placeholder="DIWALI25" className={`${inputClass} uppercase`} />
          </Labelled>
          <Labelled label="Type">
            <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })} className={inputClass}>
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed amount (₹)</option>
            </select>
          </Labelled>
          <Labelled label={draft.type === "percent" ? "Percent off" : "Rupees off"}>
            <input type="number" min={0} value={draft.value} onChange={(e) => setDraft({ ...draft, value: e.target.value })} className={inputClass} />
          </Labelled>
          <Labelled label="Max discount (₹, % only)">
            <input type="number" min={0} value={draft.maxDiscount} onChange={(e) => setDraft({ ...draft, maxDiscount: e.target.value })} placeholder="No cap" className={inputClass} />
          </Labelled>
          <Labelled label="Min order (₹)">
            <input type="number" min={0} value={draft.minAmount} onChange={(e) => setDraft({ ...draft, minAmount: e.target.value })} placeholder="0" className={inputClass} />
          </Labelled>
          <Labelled label="Valid until">
            <input type="date" value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} className={inputClass} />
          </Labelled>
          <Labelled label="Total uses">
            <input type="number" min={0} value={draft.usageLimit} onChange={(e) => setDraft({ ...draft, usageLimit: e.target.value })} placeholder="Unlimited" className={inputClass} />
          </Labelled>
          <Labelled label="Uses per customer">
            <input type="number" min={0} value={draft.perUserLimit} onChange={(e) => setDraft({ ...draft, perUserLimit: e.target.value })} placeholder="Unlimited" className={inputClass} />
          </Labelled>
          <Labelled label="Description">
            <input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Shown to travellers" className={inputClass} />
          </Labelled>
        </div>
        <button type="button" onClick={add} className="mt-4 inline-flex items-center gap-1 rounded-full bg-saffron-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-saffron-600">
          <HiPlus className="h-4 w-4" /> Create coupon
        </button>
      </div>

      {/* List */}
      {items === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">No coupons yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => {
            const expired = c.validTo && new Date(c.validTo) < new Date();
            return (
              <li key={c._id} className={`rounded-2xl border border-ink-900/10 bg-white p-5 ${c.isActive && !expired ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-base font-bold text-ink-900">{c.code}</p>
                    <p className="mt-0.5 text-sm text-ink-500">
                      {c.type === "percent"
                        ? `${c.value}% off${c.maxDiscount ? ` (max ${formatINR(c.maxDiscount)})` : ""}`
                        : `${formatINR(c.value)} off`}
                      {c.minAmount ? ` · min ${formatINR(c.minAmount)}` : ""}
                    </p>
                    {c.description && <p className="mt-1 text-xs text-ink-500">{c.description}</p>}
                  </div>
                  <div className="text-right text-xs text-ink-500">
                    <p>Used {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</p>
                    {c.validTo && (
                      <p className={expired ? "text-rose-600" : ""}>
                        {expired ? "Expired " : "Until "}
                        {new Date(c.validTo).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    )}
                  </div>
                  <button type="button" onClick={() => remove(c._id)} className="flex h-9 w-9 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50" aria-label="Delete">
                    <HiOutlineTrash className="h-4 w-4" />
                  </button>
                </div>
                <label className="mt-3 flex items-center gap-2 text-xs text-ink-500">
                  <input type="checkbox" checked={c.isActive} onChange={(e) => patch(c._id, { isActive: e.target.checked })} />
                  Active
                </label>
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

export default AdminCoupons;
