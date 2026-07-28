import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiOutlineCalendar, HiOutlineTicket, HiOutlineUser, HiLogout } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import ReviewPrompt from "../../components/reviews/ReviewPrompt";
import Section from "../../components/ui/Section";
import Button from "../../components/ui/Button";
import { formatINR } from "../../utils/format";

import { useAuth } from "../../context/AuthContext";
import { bookingsApi, usersApi } from "../../services/resourceService";

/** Short, readable date. Tolerates a missing value rather than rendering "Invalid Date". */
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "—";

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
  // The booking the user is currently cancelling (drives the modal).
  const [cancelling, setCancelling] = useState(null);
  // Which sidebar panel is showing: bookings | upcoming | profile.
  const [tab, setTab] = useState("bookings");

  /**
   * "Upcoming" = still going to happen and not cancelled. A stay counts until
   * its check-out (you're still on it on the middle nights); a tour counts
   * until its travel date.
   */
  const visible =
    bookings === null
      ? null
      : tab === "upcoming"
        ? bookings.filter((b) => {
            if (!["pending_payment", "confirmed"].includes(b.status)) return false;
            const end = b.kind === "hotel" ? b.stay?.checkOut : b.travelDate;
            return end && new Date(end) >= new Date();
          })
        : bookings;

  const loadBookings = () => bookingsApi.mine().then((data) => setBookings(data || []));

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
              <SidebarLink
                icon={<HiOutlineTicket />}
                label="My Bookings"
                active={tab === "bookings"}
                onClick={() => setTab("bookings")}
              />
              <SidebarLink
                icon={<HiOutlineUser />}
                label="Profile"
                active={tab === "profile"}
                onClick={() => setTab("profile")}
              />
              <SidebarLink
                icon={<HiOutlineCalendar />}
                label="Upcoming Trips"
                active={tab === "upcoming"}
                onClick={() => setTab("upcoming")}
              />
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

            {tab === "profile" ? (
              <ProfilePanel />
            ) : (
            <>
            <h2 className="font-heading text-2xl font-bold text-ink-900 md:text-3xl">
              {tab === "upcoming" ? "Upcoming Trips" : "My Bookings"}
            </h2>

            {error && (
              <p className="mt-5 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>
            )}

            {bookings === null && !error && (
              <p className="mt-8 text-sm text-ink-500">Loading your yatras…</p>
            )}

            {visible && visible.length === 0 && (
              tab === "upcoming" ? <NoUpcoming /> : <EmptyState />
            )}

            {visible && visible.length > 0 && (
              <ul className="mt-8 space-y-4">
                {visible.map((b) => (
                  <li
                    key={b._id}
                    className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)]"
                  >
                    <div className="grid gap-0 sm:grid-cols-[180px_1fr]">
                      {(b.hotel?.heroImageUrl || b.package?.heroImageUrl) && (
                        <img
                          src={b.hotel?.heroImageUrl || b.package.heroImageUrl}
                          alt={b.hotel?.name || b.package.title}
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
                                {b.hotel?.name || b.package?.title || "Booking"}
                              </h3>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${statusStyles[b.status] || "bg-cream-100 text-ink-500"}`}>
                              {b.status.replace("_", " ")}
                            </span>
                          </div>
                          <p className="mt-3 text-sm text-ink-500">
                            {b.kind === "hotel" ? (
                              <>
                                {fmtDate(b.stay?.checkIn)} → {fmtDate(b.stay?.checkOut)}
                                {" · "}
                                {b.stay?.nights} night{b.stay?.nights === 1 ? "" : "s"}
                                {" · "}
                                {b.stay?.rooms} room{b.stay?.rooms === 1 ? "" : "s"}
                              </>
                            ) : (
                              <>
                                Travelling {fmtDate(b.travelDate)}
                                {" · "}
                                {b.priceSnapshot.passengers} pax
                              </>
                            )}
                          </p>

                          {b.guideInfo?.arranged && (
                            <p className="mt-2 rounded-lg bg-cream-100 p-2 text-xs text-ink-500">
                              {b.guideInfo.revealed
                                ? <>🧭 Your guide: <strong className="text-ink-900">{b.guideInfo.name}</strong> · {b.guideInfo.phone}</>
                                : <>🧭 A guide is arranged. {b.guideInfo.note}</>}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-cream-200 pt-4">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                              Total paid
                            </p>
                            <p className="font-heading text-lg font-bold text-ink-900">
                              {formatINR(b.priceSnapshot.total)}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-4">
                            {["confirmed", "completed"].includes(b.status) && (
                              <Link
                                to={`/booking/${b._id}/voucher`}
                                className="text-sm font-semibold text-saffron-600 hover:text-saffron-700"
                              >
                                Voucher
                              </Link>
                            )}
                            {["pending_payment", "confirmed"].includes(b.status) && (
                              <button
                                type="button"
                                onClick={() => setCancelling(b)}
                                className="text-sm font-semibold text-rose-600 hover:text-rose-700"
                              >
                                Cancel
                              </button>
                            )}
                            <Link
                              to={
                                b.kind === "hotel"
                                  ? `/hotels/${b.hotel?.slug}`
                                  : `/packages/${b.package?.slug}`
                              }
                              className="text-sm font-semibold text-saffron-600 hover:text-saffron-700"
                            >
                              {b.kind === "hotel" ? "View hotel" : "View package"} →
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {tab === "bookings" && <ReviewPrompt />}
            </>
            )}
          </div>
        </div>
      </Section>

      {cancelling && (
        <CancelDialog
          booking={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={async () => {
            setCancelling(null);
            await loadBookings();
          }}
        />
      )}
    </>
  );
}

/**
 * Cancellation modal. Fetches the server's refund quote first so the traveller
 * sees exactly what the policy returns BEFORE they commit — the same engine
 * then runs for real on confirm, so the number can't drift.
 */
function CancelDialog({ booking, onClose, onCancelled }) {
  const [quote, setQuote] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    bookingsApi
      .cancellationQuote(booking._id)
      .then(setQuote)
      .catch((err) => setError(err.response?.data?.message || "Could not load refund details."));
  }, [booking._id]);

  const confirm = async () => {
    setError(""); setSubmitting(true);
    try {
      await bookingsApi.cancel(booking._id, reason);
      await onCancelled();
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel this booking.");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-3xl border border-cream-200 bg-white p-6 shadow-2xl sm:p-8">
        <h2 className="font-heading text-xl font-bold text-ink-900">Cancel this booking?</h2>
        <p className="mt-1 text-sm text-ink-500">
          {booking.package?.title} · {booking.reference}
        </p>

        {error && <p className="mt-4 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{error}</p>}

        {!quote && !error && <p className="mt-6 text-sm text-ink-500">Calculating your refund…</p>}

        {quote && (
          <>
            <div className="mt-5 rounded-2xl border border-cream-200 bg-cream-50 p-4 text-sm">
              {quote.refundable ? (
                <>
                  <Row label="Amount paid" value={formatINR(quote.amountPaid)} />
                  <Row label="Policy deduction" value={`− ${formatINR(quote.deduction)}`} negative />
                  <div className="mt-2 border-t border-cream-200 pt-2">
                    <Row label="You get back" value={formatINR(quote.amountRefundable)} bold />
                  </div>
                </>
              ) : (
                <p className="text-ink-500">
                  This booking hasn't been paid, so there's nothing to refund.
                </p>
              )}
              {quote.policyLabel && (
                <p className="mt-3 text-xs text-ink-500">{quote.policyLabel}</p>
              )}
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                Reason (optional)
              </span>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Helps us improve"
                className="w-full resize-none rounded-xl border border-cream-200 bg-white px-4 py-3 text-sm text-ink-900 outline-none focus:border-saffron-400 focus:ring-2 focus:ring-saffron-200"
              />
            </label>
          </>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-full px-5 py-2.5 text-sm font-semibold text-ink-500 hover:text-ink-900 disabled:opacity-50"
          >
            Keep booking
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={submitting || !quote}
            className="rounded-full bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {submitting ? "Cancelling…" : "Confirm cancellation"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold, negative }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className={bold ? "font-heading font-bold text-ink-900" : "text-ink-500"}>{label}</span>
      <span
        className={
          bold
            ? "font-heading text-lg font-bold text-emerald-700"
            : negative
              ? "font-semibold text-rose-600"
              : "text-ink-900"
        }
      >
        {value}
      </span>
    </div>
  );
}

function SidebarLink({ icon, label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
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

/**
 * Profile panel — edit the fields the backend actually accepts on
 * PATCH /users/me (name, phone, avatarUrl). Email is shown but not editable:
 * changing it would invalidate the verification the account is built on.
 */
function ProfilePanel() {
  const { user, refetchMe } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "",
    phone: user.phone || "",
    avatarUrl: user.avatarUrl || "",
  });
  const [status, setStatus] = useState({ error: "", saved: false });
  const [saving, setSaving] = useState(false);

  const dirty =
    form.name !== (user.name || "") ||
    form.phone !== (user.phone || "") ||
    form.avatarUrl !== (user.avatarUrl || "");

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setStatus({ error: "", saved: false });
  };

  const save = async () => {
    if (!form.name.trim()) {
      setStatus({ error: "Name can't be empty.", saved: false });
      return;
    }
    setStatus({ error: "", saved: false });
    setSaving(true);
    try {
      await usersApi.updateMe({
        name: form.name.trim(),
        phone: form.phone.trim(),
        avatarUrl: form.avatarUrl.trim(),
      });
      // Pull the canonical user back so the navbar avatar updates too.
      await refetchMe();
      setStatus({ error: "", saved: true });
    } catch (err) {
      setStatus({ error: err.response?.data?.message || "Could not save.", saved: false });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h2 className="font-heading text-2xl font-bold text-ink-900 md:text-3xl">Profile</h2>
      <p className="mt-1 text-sm text-ink-500">Your details, used to fill in bookings.</p>

      <div className="mt-8 rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Full name">
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={fieldClass}
            />
          </Field>

          <Field label="Phone">
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+919876543210"
              className={fieldClass}
            />
          </Field>
        </div>

        <div className="mt-5">
          <Field label="Avatar image URL (optional)">
            <input
              value={form.avatarUrl}
              onChange={(e) => set("avatarUrl", e.target.value)}
              placeholder="https://…"
              className={fieldClass}
            />
          </Field>
        </div>

        {/* Read-only account facts. */}
        <dl className="mt-6 grid gap-3 border-t border-cream-200 pt-6 sm:grid-cols-2">
          <ReadOnly label="Email" value={user.email || "—"} />
          <ReadOnly
            label="Email verified"
            value={user.emailVerified ? "Yes" : "Not yet"}
            tone={user.emailVerified ? "good" : "warn"}
          />
        </dl>

        {!user.emailVerified && (
          <Link
            to="/verify"
            className="mt-4 inline-block text-sm font-semibold text-saffron-600 hover:text-saffron-700"
          >
            Verify your email →
          </Link>
        )}

        {status.error && (
          <p className="mt-5 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{status.error}</p>
        )}
        {status.saved && (
          <p className="mt-5 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700">
            Profile saved.
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={save}
            disabled={saving || !dirty}
            className="rounded-full bg-saffron-500 px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-saffron-600 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function ReadOnly({ label, value, tone }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</dt>
      <dd
        className={`mt-0.5 text-sm font-medium ${
          tone === "good" ? "text-emerald-700" : tone === "warn" ? "text-amber-700" : "text-ink-900"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

const fieldClass =
  "w-full rounded-xl border border-cream-200 bg-cream-50 px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors focus:border-saffron-400 focus:bg-white focus:ring-2 focus:ring-saffron-200";

function NoUpcoming() {
  return (
    <div className="mt-8 rounded-3xl border border-dashed border-cream-300 bg-white p-12 text-center">
      <p className="font-heading text-xl font-bold text-ink-900">No upcoming trips</p>
      <p className="mt-2 text-sm text-ink-500">
        Nothing on the calendar right now. Past and cancelled bookings are under My Bookings.
      </p>
      <Button to="/packages" size="md" className="mt-6">Plan a yatra</Button>
    </div>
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
