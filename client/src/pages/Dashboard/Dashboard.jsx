import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineCalendar, HiOutlineTicket, HiOutlineUser, HiLogout } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Button from "../../components/ui/Button";
import { formatINR } from "../../utils/format";

import { useAuth } from "../../context/AuthContext";
import { bookingsApi } from "../../services/resourceService";

const statusStyles = {
  pending_payment: "bg-amber-500/10 text-amber-700",
  confirmed:       "bg-emerald-500/10 text-emerald-700",
  cancelled:       "bg-rose-500/10 text-rose-700",
  completed:       "bg-saffron-500/10 text-saffron-700",
};

function Dashboard() {
  const { user, signOut } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    bookingsApi
      .mine()
      .then((data) => { if (!cancelled) setBookings(data || []); })
      .catch((err) => setError(err.response?.data?.message || "Could not load bookings"));
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="My Dashboard"
        title={`Namaste, ${user.name}`}
        description="Manage your bookings, profile and upcoming yatras."
        crumbs={[{ label: "Home", to: "/" }, { label: "Dashboard", to: "/dashboard" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Sidebar */}
          <aside className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] lg:sticky lg:top-28 lg:h-fit">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 font-heading font-bold text-white">
                {user.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-bold text-ink-900">{user.name}</p>
                <p className="truncate text-xs text-ink-500">{user.email || user.phone}</p>
              </div>
            </div>

            <nav className="mt-6 space-y-1">
              <SidebarLink icon={<HiOutlineTicket />} label="My Bookings" active />
              <SidebarLink icon={<HiOutlineUser />}   label="Profile" />
              <SidebarLink icon={<HiOutlineCalendar />} label="Upcoming Trips" />
            </nav>

            <Link
              to="/become-a-guide"
              className="mt-6 block rounded-2xl bg-gradient-to-br from-saffron-500/10 to-saffron-500/0 p-4 ring-1 ring-saffron-500/20 transition-colors hover:ring-saffron-500/40"
            >
              <p className="font-heading text-sm font-bold text-ink-900">Become a ViaTrip Guide</p>
              <p className="mt-1 text-xs text-ink-500">Know the sacred cities well? Apply to guide pilgrims →</p>
            </Link>

            <button
              onClick={signOut}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-cream-200 py-3 text-sm font-semibold text-ink-900 transition-colors hover:border-rose-300 hover:text-rose-700"
            >
              <HiLogout className="h-4 w-4" /> Sign out
            </button>
          </aside>

          {/* Bookings list */}
          <div>
            {!user.emailVerified && (
              <Link to="/verify" className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 transition-colors hover:bg-amber-100">
                <span>⚠️ Please verify your email to enable bookings.</span>
                <span className="font-semibold underline">Verify now →</span>
              </Link>
            )}

            <h2 className="font-heading text-2xl font-bold text-ink-900 md:text-3xl">
              My Bookings
            </h2>

            {error && (
              <p className="mt-5 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>
            )}

            {bookings === null && !error && (
              <p className="mt-8 text-sm text-ink-500">Loading your yatras…</p>
            )}

            {bookings && bookings.length === 0 && (
              <EmptyState />
            )}

            {bookings && bookings.length > 0 && (
              <ul className="mt-8 space-y-4">
                {bookings.map((b) => (
                  <li
                    key={b._id}
                    className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)]"
                  >
                    <div className="grid gap-0 sm:grid-cols-[180px_1fr]">
                      {b.package?.heroImageUrl && (
                        <img
                          src={b.package.heroImageUrl}
                          alt={b.package.title}
                          className="h-40 w-full object-cover sm:h-full"
                        />
                      )}
                      <div className="flex flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                                {b.reference}
                              </p>
                              <h3 className="mt-1 font-heading text-lg font-bold text-ink-900">
                                {b.package?.title ?? "Yatra"}
                              </h3>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${statusStyles[b.status] || "bg-cream-100 text-ink-500"}`}>
                              {b.status.replace("_", " ")}
                            </span>
                          </div>
                          <p className="mt-3 text-sm text-ink-500">
                            Travelling {new Date(b.travelDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            {" · "}
                            {b.priceSnapshot.passengers} pax
                          </p>

                          {b.guideInfo?.arranged && (
                            <p className="mt-2 rounded-lg bg-cream-100 p-2 text-xs text-ink-500">
                              {b.guideInfo.revealed
                                ? <>🧭 Your guide: <strong className="text-ink-900">{b.guideInfo.name}</strong> · {b.guideInfo.phone}</>
                                : <>🧭 A guide is arranged. {b.guideInfo.note}</>}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex items-end justify-between border-t border-cream-200 pt-4">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                              Total paid
                            </p>
                            <p className="font-heading text-lg font-bold text-ink-900">
                              {formatINR(b.priceSnapshot.total)}
                            </p>
                          </div>
                          <Link
                            to={`/packages/${b.package?.slug}`}
                            className="text-sm font-semibold text-saffron-600 hover:text-saffron-700"
                          >
                            View package →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}

function SidebarLink({ icon, label, active }) {
  return (
    <button
      type="button"
      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
        active
          ? "bg-saffron-500/10 text-saffron-700"
          : "text-ink-500 hover:bg-cream-100 hover:text-ink-900"
      }`}
    >
      <span className={`text-lg ${active ? "text-saffron-600" : "text-ink-500"}`}>{icon}</span>
      {label}
    </button>
  );
}

function EmptyState() {
  return (
    <div className="mt-8 rounded-3xl border border-dashed border-cream-300 bg-white p-12 text-center">
      <p className="font-heading text-xl font-bold text-ink-900">No bookings yet</p>
      <p className="mt-2 text-sm text-ink-500">
        Your future yatras will appear here once you book your first package.
      </p>
      <Button to="/packages" size="md" className="mt-6">Explore packages</Button>
    </div>
  );
}

export default Dashboard;
