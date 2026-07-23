import { useEffect, useState } from "react";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import DataTable from "../../components/admin/DataTable";
import { adminApi } from "../../services/adminService";

function AdminUsers() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    adminApi.listUsers().then(setRows).catch((err) =>
      setError(err.response?.data?.message || "Failed to load users")
    );
  }, []);

  const toggle = async (u) => {
    const next = u.status === "active" ? "suspended" : "active";
    setBusyId(u._id);
    try {
      const updated = await adminApi.setUserStatus(u._id, next);
      setRows((rs) => rs.map((r) => (r._id === u._id ? { ...r, status: updated.status ?? next } : r)));
    } catch (err) {
      setError(err.response?.data?.message || "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <AdminPageHeader title="Users" subtitle="Everyone who has signed up on ViaTrip." />

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}

      <DataTable
        loading={rows === null && !error}
        rows={rows || []}
        empty="No users yet."
        columns={[
          {
            key: "name",
            header: "User",
            render: (r) => (
              <div>
                <p className="font-medium text-ink-900">{r.name}</p>
                <p className="text-xs text-ink-500">{r.email || r.phone}</p>
              </div>
            ),
          },
          {
            key: "role",
            header: "Role",
            render: (r) => (
              <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${
                r.role === "admin"
                  ? "bg-saffron-500/15 text-saffron-700"
                  : "bg-cream-100 text-ink-500"
              }`}>
                {r.role}
              </span>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (r) => (
              <span className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${
                r.status === "active"
                  ? "bg-emerald-500/15 text-emerald-700"
                  : "bg-rose-500/15 text-rose-700"
              }`}>
                {r.status}
              </span>
            ),
          },
          {
            key: "createdAt",
            header: "Joined",
            render: (r) => new Date(r.createdAt).toLocaleDateString("en-IN"),
          },
          {
            key: "actions",
            header: "",
            className: "text-right",
            render: (r) => (
              <button
                type="button"
                disabled={busyId === r._id || r.role === "admin"}
                onClick={() => toggle(r)}
                className="rounded-full border border-ink-900/10 px-3 py-1.5 text-xs font-semibold text-ink-900 transition-colors hover:border-rose-300 hover:text-rose-700 disabled:opacity-40"
              >
                {busyId === r._id ? "…" : r.status === "active" ? "Suspend" : "Activate"}
              </button>
            ),
          },
        ]}
      />
    </>
  );
}

export default AdminUsers;
