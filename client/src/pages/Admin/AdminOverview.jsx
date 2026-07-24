import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  HiOutlineCurrencyRupee,
  HiOutlineTicket,
  HiOutlineUsers,
  HiOutlineCollection,
  HiOutlineMail,
} from "react-icons/hi";

import AdminPageHeader from "../../components/admin/AdminPageHeader";
import StatCard from "../../components/admin/StatCard";
import DataTable from "../../components/admin/DataTable";

import { adminApi } from "../../services/adminService";
import { useAuth } from "../../context/AuthContext";
import { formatINR } from "../../utils/format";

const statusStyle = {
  pending_payment: "bg-amber-500/15 text-amber-700",
  confirmed:       "bg-emerald-500/15 text-emerald-700",
  cancelled:       "bg-rose-500/15 text-rose-700",
  completed:       "bg-saffron-500/15 text-saffron-700",
};

function AdminOverview() {
  const { user } = useAuth();
  const isManager = user?.role === "manager";
  const isAdmin = user?.role === "admin";

  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi.stats().then(setStats).catch((err) =>
      setError(err.response?.data?.message || "Could not load stats")
    );
  }, []);

  return (
    <>
      <AdminPageHeader
        title="Overview"
        subtitle={
          isManager
            ? "Your website at a glance — content, catalog and reviews."
            : "Business at a glance — revenue, bookings, guides and users."
        }
      />

      {error && (
        <p className="mb-6 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isAdmin && (
          <>
            <StatCard
              label="Revenue · Last 30d"
              value={formatINR(stats?.revenue.last30d ?? 0)}
              sub={`Lifetime: ${formatINR(stats?.revenue.lifetime ?? 0)}`}
              icon={<HiOutlineCurrencyRupee />}
              accent="saffron"
            />
            <StatCard
              label="Bookings"
              value={stats?.bookings.total ?? "—"}
              sub={`${stats?.bookings.confirmed ?? 0} confirmed · ${stats?.bookings.pending ?? 0} pending`}
              icon={<HiOutlineTicket />}
              accent="gold"
            />
            <StatCard
              label="Users & Guides"
              value={stats?.users.total ?? "—"}
              sub={`${stats?.users.guides ?? 0} guides · ${stats?.guideApplications?.pending ?? 0} pending`}
              icon={<HiOutlineUsers />}
              accent="ink"
            />
          </>
        )}
        <StatCard
          label="Catalog"
          value={stats?.catalog.packages ?? "—"}
          sub={`${stats?.catalog.destinations ?? 0} destinations`}
          icon={<HiOutlineCollection />}
          accent="emerald"
        />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {isAdmin && (
          <div className="rounded-2xl border border-ink-900/10 bg-white p-6">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Complaints</p>
            <p className="mt-2 font-heading text-2xl font-bold text-ink-900">
              {stats?.inbox.contacts ?? "—"} unread messages
            </p>
            <p className="text-xs text-ink-500">
              {stats?.guideApplications?.pending ?? 0} guide applications pending
            </p>
            <Link
              to="/admin/inbox"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-saffron-600 hover:text-saffron-700"
            >
              <HiOutlineMail className="h-4 w-4" /> Open complaints →
            </Link>
          </div>
        )}

        <div className="rounded-2xl border border-ink-900/10 bg-white p-6">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Quick actions</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {isManager && (
              <>
                <QuickLink to="/admin/packages">Manage packages</QuickLink>
                <QuickLink to="/admin/destinations">Manage destinations</QuickLink>
                <QuickLink to="/admin/gallery">Gallery</QuickLink>
                <QuickLink to="/admin/site-content">Site content</QuickLink>
              </>
            )}
            {isAdmin && (
              <>
                <QuickLink to="/admin/bookings">All bookings</QuickLink>
                <QuickLink to="/admin/guides">Guides</QuickLink>
                <QuickLink to="/admin/users">Users</QuickLink>
              </>
            )}
          </div>
        </div>
      </div>

      {isAdmin && (
      <section className="mt-10">
        <h2 className="mb-4 font-heading text-lg font-bold text-ink-900">Recent bookings</h2>
        <DataTable
          loading={!stats && !error}
          rows={stats?.recentBookings ?? []}
          empty="No bookings yet."
          columns={[
            {
              key: "reference",
              header: "Ref",
              render: (r) => <span className="font-mono text-xs">{r.reference}</span>,
            },
            {
              key: "user",
              header: "User",
              render: (r) => (
                <div>
                  <p className="font-medium text-ink-900">{r.user?.name ?? "—"}</p>
                  <p className="text-xs text-ink-500">{r.user?.email}</p>
                </div>
              ),
            },
            {
              key: "package",
              header: "Package",
              render: (r) => r.package?.title ?? "—",
            },
            {
              key: "travelDate",
              header: "Travel",
              render: (r) => new Date(r.travelDate).toLocaleDateString("en-IN"),
            },
            {
              key: "total",
              header: "Total",
              render: (r) => (
                <span className="font-semibold text-ink-900">
                  {formatINR(r.priceSnapshot?.total)}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (r) => (
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${statusStyle[r.status] || "bg-cream-100 text-ink-500"}`}
                >
                  {r.status.replace("_", " ")}
                </span>
              ),
            },
          ]}
        />
      </section>
      )}
    </>
  );
}

function QuickLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center rounded-full border border-ink-900/10 px-4 py-2 text-xs font-semibold text-ink-900 transition-colors hover:border-saffron-300 hover:text-saffron-600"
    >
      {children}
    </Link>
  );
}

export default AdminOverview;
