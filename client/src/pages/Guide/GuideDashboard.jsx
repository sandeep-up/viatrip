import { useEffect, useState } from "react";
import { HiOutlineCalendar, HiOutlineUserGroup, HiOutlinePhone, HiOutlineMail, HiLogout } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Seo from "../../components/common/Seo";

import { useAuth } from "../../context/AuthContext";
import { guideApi } from "../../services/guideService";

const statusStyle = {
  confirmed: "bg-emerald-500/15 text-emerald-700",
  completed: "bg-saffron-500/15 text-saffron-700",
  pending_payment: "bg-amber-500/15 text-amber-700",
  cancelled: "bg-rose-500/15 text-rose-700",
  refunded: "bg-ink-900/10 text-ink-700",
};

/**
 * Guide dashboard: the bookings assigned to this guide — which customers they
 * need to attend, on what dates, with contact details.
 */
function GuideDashboard() {
  const { user, signOut, refetchMe } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [profile, setProfile] = useState(null);
  const [available, setAvailable] = useState(user.isAvailable !== false);
  const [error, setError] = useState("");

  useEffect(() => {
    guideApi.myBookings().then(setBookings).catch((e) => setError(e.response?.data?.message || "Failed to load"));
    guideApi.myProfile().then(setProfile).catch(() => {});
  }, []);

  const toggleAvailability = async () => {
    const next = !available;
    setAvailable(next);
    try {
      await guideApi.setAvailability(next);
      await refetchMe();
    } catch {
      setAvailable(!next); // revert on failure
    }
  };

  const now = new Date();
  const upcoming = (bookings || []).filter((b) => new Date(b.travelDate) >= now);
  const past = (bookings || []).filter((b) => new Date(b.travelDate) < now);

  return (
    <>
      <Seo title="Guide Dashboard" />
      <PageHeader
        eyebrow="Guide Portal"
        title={`Namaste, ${user.name}`}
        description="These are the pilgrims and trips assigned to you."
        crumbs={[{ label: "Home", to: "/" }, { label: "Guide Dashboard", to: "/guide" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          {/* Profile sidebar */}
          <aside className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] lg:sticky lg:top-28 lg:h-fit">
            <div className="flex items-center gap-4">
              {profile?.photoUrl ? (
                <img src={profile.photoUrl} alt={user.name} className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 font-heading font-bold text-white">
                  {user.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-bold text-ink-900">{user.name}</p>
                <p className="text-xs text-saffron-600">Verified Guide</p>
              </div>
            </div>

            {profile && (
              <dl className="mt-5 space-y-3 text-sm">
                {profile.city && <Row label="City" value={profile.city} />}
                {profile.experienceYears != null && <Row label="Experience" value={`${profile.experienceYears} years`} />}
                {profile.languages?.length > 0 && <Row label="Languages" value={profile.languages.join(", ")} />}
              </dl>
            )}

            <div className="mt-5 rounded-2xl bg-cream-50 p-4 text-center">
              <p className="font-heading text-2xl font-bold text-saffron-600">{upcoming.length}</p>
              <p className="text-[10px] uppercase tracking-widest text-ink-500">Upcoming trips</p>
            </div>

            {/* Availability toggle — controls whether auto-assign can pick you */}
            <button
              type="button"
              onClick={toggleAvailability}
              className={`mt-5 flex w-full items-center justify-between rounded-2xl border p-4 transition-colors ${
                available ? "border-emerald-300 bg-emerald-50" : "border-cream-200 bg-cream-50"
              }`}
            >
              <span className="text-left">
                <span className="block font-heading text-sm font-bold text-ink-900">
                  {available ? "Available for trips" : "Not available"}
                </span>
                <span className="text-[10px] text-ink-500">
                  {available ? "You can be auto-assigned" : "You won't be auto-assigned"}
                </span>
              </span>
              <span className={`relative h-6 w-11 rounded-full transition-colors ${available ? "bg-emerald-500" : "bg-ink-900/20"}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${available ? "left-[22px]" : "left-0.5"}`} />
              </span>
            </button>

            <button
              onClick={signOut}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-cream-200 py-3 text-sm font-semibold text-ink-900 transition-colors hover:border-rose-300 hover:text-rose-700"
            >
              <HiLogout className="h-4 w-4" /> Sign out
            </button>
          </aside>

          {/* Bookings */}
          <div>
            {error && <p className="mb-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>}
            {bookings === null && !error && <p className="text-ink-500">Loading your assignments…</p>}
            {bookings && bookings.length === 0 && (
              <div className="rounded-3xl border border-dashed border-cream-300 bg-white p-12 text-center">
                <p className="font-heading text-xl font-bold text-ink-900">No assignments yet</p>
                <p className="mt-2 text-sm text-ink-500">When an admin assigns you to a booking, it appears here with the customer's details.</p>
              </div>
            )}

            {upcoming.length > 0 && (
              <>
                <h2 className="mb-4 font-heading text-xl font-bold text-ink-900">Upcoming</h2>
                <ul className="space-y-4">{upcoming.map((b) => <BookingCard key={b._id} b={b} />)}</ul>
              </>
            )}
            {past.length > 0 && (
              <>
                <h2 className="mb-4 mt-10 font-heading text-xl font-bold text-ink-900">Past trips</h2>
                <ul className="space-y-4">{past.map((b) => <BookingCard key={b._id} b={b} muted />)}</ul>
              </>
            )}
          </div>
        </div>
      </Section>
    </>
  );

  function BookingCard({ b, muted }) {
    return (
      <li className={`overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)] ${muted ? "opacity-80" : ""}`}>
        <div className="grid gap-0 sm:grid-cols-[160px_1fr]">
          {b.package?.heroImageUrl && (
            <img src={b.package.heroImageUrl} alt={b.package.title} className="h-36 w-full object-cover sm:h-full" />
          )}
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{b.reference}</p>
                <h3 className="mt-1 font-heading text-lg font-bold text-ink-900">{b.package?.title ?? "Yatra"}</h3>
              </div>
              <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${statusStyle[b.status] || "bg-cream-100 text-ink-500"}`}>
                {b.status.replace("_", " ")}
              </span>
            </div>

            <div className="mt-3 grid gap-2 text-sm text-ink-500 sm:grid-cols-2">
              <span className="inline-flex items-center gap-2"><HiOutlineCalendar className="h-4 w-4 text-saffron-500" /> {new Date(b.travelDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
              <span className="inline-flex items-center gap-2"><HiOutlineUserGroup className="h-4 w-4 text-saffron-500" /> {b.priceSnapshot?.passengers} passenger(s)</span>
            </div>

            <div className="mt-4 rounded-2xl bg-cream-50 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">Customer to attend</p>
              <p className="mt-1 font-heading text-base font-bold text-ink-900">{b.contact?.name || b.user?.name}</p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
                <a href={`tel:${b.contact?.phone}`} className="inline-flex items-center gap-1 hover:text-saffron-600"><HiOutlinePhone className="h-3.5 w-3.5" /> {b.contact?.phone}</a>
                <a href={`mailto:${b.contact?.email}`} className="inline-flex items-center gap-1 hover:text-saffron-600"><HiOutlineMail className="h-3.5 w-3.5" /> {b.contact?.email}</a>
              </div>
            </div>

            {b.notes && <p className="mt-3 text-xs italic text-ink-500">Note from customer: {b.notes}</p>}
          </div>
        </div>
      </li>
    );
  }
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <dt className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</dt>
      <dd className="text-right text-ink-900">{value}</dd>
    </div>
  );
}

export default GuideDashboard;
