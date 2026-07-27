import { useEffect, useState } from "react";
import { HiOutlineRefresh, HiCheck, HiX } from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import { adminApi } from "../../services/adminService";
import { formatINR } from "../../utils/format";

const FILTERS = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "processed", label: "Processed" },
  { value: "failed", label: "Failed" },
  { value: "rejected", label: "Rejected" },
];

const STATUS_STYLES = {
  pending:   "bg-amber-500/10 text-amber-700",
  approved:  "bg-sky-500/10 text-sky-700",
  processed: "bg-emerald-500/10 text-emerald-700",
  failed:    "bg-rose-500/10 text-rose-700",
  rejected:  "bg-ink-900/10 text-ink-500",
};

/**
 * Admin: review and pay out refunds.
 *
 * With auto-approval on (the default), refunds arrive already `processed` and
 * this page is mostly a ledger. It becomes an action queue when auto-approval
 * is switched off, or when Razorpay rejects a payout and it needs a retry.
 */
function AdminRefunds() {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = (s = status) => adminApi.listRefunds(s || undefined).then(setItems);

  useEffect(() => {
    setItems(null);
    load(status).catch((e) => setError(e.response?.data?.message || "Load failed"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const act = async (id, fn, confirmMsg) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setError(""); setBusyId(id);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Action failed");
      await load();
    } finally {
      setBusyId("");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Refunds"
        subtitle="Cancellation refunds, their policy deduction, and payout status."
      />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatus(f.value)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              status === f.value
                ? "border-saffron-500 bg-saffron-500 text-white"
                : "border-ink-900/10 bg-white text-ink-900 hover:border-saffron-300"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {items === null ? (
        <p className="text-ink-500">Loading…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink-900/10 bg-white p-12 text-center text-ink-500">
          No refunds{status ? ` with status "${status}"` : ""}.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r._id} className="rounded-2xl border border-ink-900/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-ink-900">
                      {r.booking?.reference || "—"}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[r.status] || ""}`}>
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-ink-900">
                    {r.user?.name} · <span className="text-ink-500">{r.user?.email}</span>
                  </p>
                  <p className="mt-1 text-xs text-ink-500">{r.policyLabel}</p>
                  {r.reason && <p className="mt-1 text-xs italic text-ink-500">Reason: {r.reason}</p>}
                  {r.failureReason && (
                    <p className="mt-1 text-xs font-semibold text-rose-600">{r.failureReason}</p>
                  )}
                  {r.providerRefundId && (
                    <p className="mt-1 font-mono text-[10px] text-ink-500">{r.providerRefundId}</p>
                  )}
                </div>

                <div className="text-right">
                  <p className="font-heading text-lg font-bold text-ink-900">
                    {formatINR(r.amountRefundable)}
                  </p>
                  <p className="text-[10px] uppercase tracking-widest text-ink-500">
                    paid {formatINR(r.amountPaid)} · kept {formatINR(r.deduction)}
                  </p>
                  <p className="mt-1 text-[10px] text-ink-500">
                    {new Date(r.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric", month: "short", year: "numeric",
                    })}
                  </p>
                </div>
              </div>

              {["pending", "approved", "failed"].includes(r.status) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-900/5 pt-4">
                  {r.status === "failed" ? (
                    <button
                      type="button"
                      disabled={busyId === r._id}
                      onClick={() => act(r._id, () => adminApi.retryRefund(r._id))}
                      className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
                    >
                      <HiOutlineRefresh className="h-4 w-4" /> Retry payout
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === r._id}
                      onClick={() =>
                        act(
                          r._id,
                          () => adminApi.approveRefund(r._id),
                          `Pay out ${formatINR(r.amountRefundable)} to ${r.user?.name}?`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <HiCheck className="h-4 w-4" /> Approve & pay out
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === r._id}
                    onClick={() => {
                      const reason = prompt("Reason for rejecting this refund?");
                      if (reason === null) return;
                      act(r._id, () => adminApi.rejectRefund(r._id, reason));
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-ink-900/10 px-4 py-2 text-xs font-semibold text-rose-600 hover:border-rose-300 disabled:opacity-50"
                  >
                    <HiX className="h-4 w-4" /> Reject
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default AdminRefunds;
