import { useEffect, useState } from "react";
import { Link, useLocation, useParams, Navigate } from "react-router-dom";
import { HiCheckCircle, HiOutlineTicket, HiOutlineCalendar, HiOutlineUserGroup, HiOutlineMail, HiOutlinePhone } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Button from "../../components/ui/Button";
import { formatINR } from "../../utils/format";

import { bookingsApi } from "../../services/resourceService";

/**
 * Post-payment success screen.
 *
 * Prefers the router-state payload passed by the booking wizard (fresh &
 * server-verified). Falls back to fetching /bookings/mine/:id so the URL
 * is shareable / refreshable.
 */
function BookingConfirmation() {
  const { id } = useParams();
  const { state } = useLocation();

  const [booking, setBooking] = useState(state?.booking ?? null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (booking) return;
    bookingsApi
      .detail(id)
      .then(setBooking)
      .catch((err) => setError(err.response?.data?.message || "Booking not found"));
  }, [booking, id]);

  if (error) return <Navigate to="/dashboard" replace />;
  if (!booking) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-24 text-ink-500">
        Loading your confirmation…
      </div>
    );
  }

  const pkg = booking.package || state?.pkg || {};
  const isStay = booking.kind === "hotel";

  const fmtDate = (d) =>
    d
      ? new Date(d).toLocaleDateString("en-IN", {
          weekday: "short", day: "numeric", month: "short", year: "numeric",
        })
      : "—";

  return (
    <>
      <PageHeader
        eyebrow="Booking Confirmed"
        title="Namaste — your yatra is booked"
        description="A confirmation email is on its way. Our yatra manager will reach out within 24 hours."
        crumbs={[{ label: "Home", to: "/" }, { label: "Booking Confirmed", to: "#" }]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="mx-auto max-w-3xl">
          {/* Success card */}
          <div className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)]">
            <div className="bg-gradient-to-br from-saffron-500 to-saffron-600 p-8 text-white">
              <HiCheckCircle className="h-14 w-14" />
              <h2 className="mt-4 font-heading text-2xl font-bold sm:text-3xl">
                Payment successful
              </h2>
              <p className="mt-2 text-sm text-white/85">
                Reference · <strong className="font-mono">{booking.reference}</strong>
              </p>
            </div>

            <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
              <Fact
                icon={<HiOutlineTicket />}
                label={isStay ? "Hotel" : "Package"}
                value={(isStay ? booking.hotel?.name : pkg.title) || "—"}
              />
              <Fact
                icon={<HiOutlineCalendar />}
                label={isStay ? "Stay" : "Travel date"}
                value={
                  isStay
                    ? `${fmtDate(booking.stay?.checkIn)} → ${fmtDate(booking.stay?.checkOut)}`
                    : fmtDate(booking.travelDate)
                }
              />
              <Fact
                icon={<HiOutlineUserGroup />}
                label={isStay ? "Rooms & guests" : "Passengers"}
                value={
                  isStay
                    ? `${booking.stay?.rooms} room(s) · ${booking.stay?.guests} guest(s)`
                    : `${booking.priceSnapshot.passengers}`
                }
              />
              <Fact
                icon={<HiOutlineTicket />}
                label="Amount paid"
                value={formatINR(booking.priceSnapshot.total)}
              />
              <Fact icon={<HiOutlineMail />}  label="Contact email" value={booking.contact.email} />
              <Fact icon={<HiOutlinePhone />} label="Contact phone" value={booking.contact.phone} />
            </div>
          </div>

          {/* What's next */}
          <div className="mt-8 rounded-3xl border border-cream-200 bg-white p-6 sm:p-8">
            <h3 className="font-heading text-lg font-bold text-ink-900">What happens next?</h3>
            <ol className="mt-4 space-y-3 text-sm text-ink-500">
              <NextStep n="1" title="Confirmation email">
                Your invoice and itinerary will land in <strong className="text-ink-900">{booking.contact.email}</strong> within a few minutes.
              </NextStep>
              <NextStep n="2" title="Yatra manager introduction">
                Our team will WhatsApp you at <strong className="text-ink-900">{booking.contact.phone}</strong> within 24 hours.
              </NextStep>
              <NextStep n="3" title="Pre-departure checklist">
                Two weeks before travel, we'll share a packing list, temple etiquette guide and pickup arrangements.
              </NextStep>
            </ol>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button to={`/booking/${booking._id}/voucher`} variant="primary" size="lg">View travel voucher</Button>
            <Button to="/dashboard" variant="outline" size="lg">Go to my dashboard</Button>
            <Button to="/packages"  variant="ghost" size="lg">Browse more yatras</Button>
          </div>

          <p className="mt-6 text-center text-xs text-ink-500">
            Need help? Reply to your confirmation email or{" "}
            <Link to="/contact" className="font-semibold text-saffron-600 hover:underline">
              talk to us
            </Link>
            .
          </p>
        </div>
      </Section>
    </>
  );
}

function Fact({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full bg-saffron-500/10 text-saffron-600">
        {icon}
      </span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</p>
        <p className="text-sm font-medium text-ink-900">{value}</p>
      </div>
    </div>
  );
}

function NextStep({ n, title, children }) {
  return (
    <li className="flex items-start gap-4">
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-saffron-500/10 font-heading text-sm font-bold text-saffron-600">
        {n}
      </span>
      <div>
        <p className="font-heading text-sm font-bold text-ink-900">{title}</p>
        <p className="mt-0.5 text-ink-500">{children}</p>
      </div>
    </li>
  );
}

export default BookingConfirmation;
