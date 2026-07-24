import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { HiChevronLeft, HiChevronRight, HiOutlineTrash, HiPlus, HiOutlineShieldCheck } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Stepper from "../../components/booking/Stepper";
import PriceSummary from "../../components/booking/PriceSummary";

import { useAuth } from "../../context/AuthContext";
import { useSite } from "../../context/SiteContext";
import { packagesApi, bookingsApi } from "../../services/resourceService";
import { loadRazorpay, openCheckout } from "../../utils/razorpay";
import { Link } from "react-router-dom";
import { HiOutlineBadgeCheck } from "react-icons/hi";

/**
 * 4-step booking wizard.
 *
 * Steps: 1 Date  ·  2 Passengers  ·  3 Contact  ·  4 Review + Pay
 *
 * The final step calls POST /bookings, receives the Razorpay order,
 * opens Checkout, then calls POST /bookings/verify. On success we
 * navigate to /booking/:id/confirmation with a hydrated state object.
 */
const STEPS = [
  { key: "date",       label: "Dates" },
  { key: "passengers", label: "Passengers" },
  { key: "contact",    label: "Contact" },
  { key: "review",     label: "Review" },
];

function Booking() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, initializing } = useAuth();
  const site = useSite();

  const [pkg, setPkg] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [step, setStep] = useState(0);
  const [travelDate, setTravelDate] = useState("");
  const [passengers, setPassengers] = useState([
    { name: user?.name || "", age: "", gender: "male" },
  ]);
  const [contact, setContact] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Fetch package from the server (falls back gracefully if the API is offline).
  useEffect(() => {
    let cancelled = false;
    packagesApi
      .bySlug(slug)
      .then((data) => { if (!cancelled) setPkg(data); })
      .catch((err) =>
        setLoadError(err.response?.data?.message || "Could not load package")
      );
    return () => { cancelled = true; };
  }, [slug]);

  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3); // require at least 3 days lead time
    return d.toISOString().slice(0, 10);
  }, []);

  if (initializing) return <FullPageMessage>Loading…</FullPageMessage>;
  if (!user) return <Navigate to="/login" replace state={{ from: `/book/${slug}` }} />;
  if (loadError) return <FullPageMessage tone="error">{loadError}</FullPageMessage>;
  if (!pkg) return <FullPageMessage>Loading yatra…</FullPageMessage>;
  // Custom/quote-based packages have no fixed price to charge — send these to Contact instead.
  if (pkg.priceOnRequest) return <Navigate to="/contact" replace />;

  // Verification gate (admin-configurable). Block booking until required.
  const needEmail = site.booking?.requireEmailVerification !== false && !user.emailVerified;
  const needPhone = site.booking?.requirePhoneVerification && !user.phoneVerified;
  if (needEmail || needPhone) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6 pt-28">
        <div className="max-w-md rounded-3xl border border-cream-200 bg-white p-8 text-center shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)]">
          <HiOutlineBadgeCheck className="mx-auto h-14 w-14 text-saffron-500" />
          <h2 className="mt-4 font-heading text-2xl font-bold text-ink-900">Verify to book</h2>
          <p className="mt-3 text-sm text-ink-500">
            Please verify your {needEmail ? "email" : ""}{needEmail && needPhone ? " and " : ""}{needPhone ? "phone number" : ""} before booking a yatra. It only takes a minute.
          </p>
          <Link to="/verify" className="mt-6 inline-block rounded-full bg-saffron-500 px-6 py-3 text-sm font-semibold text-white hover:bg-saffron-600">
            Verify my account
          </Link>
        </div>
      </div>
    );
  }

  const goNext = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const goPrev = () => setStep((s) => Math.max(s - 1, 0));

  const addPassenger = () => {
    if (passengers.length >= 20) return;
    setPassengers([...passengers, { name: "", age: "", gender: "male" }]);
  };
  const updatePassenger = (i, patch) => {
    setPassengers(passengers.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  };
  const removePassenger = (i) => {
    if (passengers.length === 1) return;
    setPassengers(passengers.filter((_, idx) => idx !== i));
  };

  // ---- Step validators ---------------------------------------------------
  const stepValid = () => {
    if (step === 0) return Boolean(travelDate) && travelDate >= minDate;
    if (step === 1)
      return (
        passengers.length > 0 &&
        passengers.every(
          (p) => p.name.trim().length >= 2 && Number(p.age) >= 0 && Number(p.age) <= 120
        )
      );
    if (step === 2)
      return (
        contact.name.trim().length >= 2 &&
        /^\S+@\S+\.\S+$/.test(contact.email) &&
        /^\+?[0-9]{8,15}$/.test(contact.phone)
      );
    return true;
  };

  // ---- Final submit ------------------------------------------------------
  const handleConfirmAndPay = async () => {
    setError(""); setSubmitting(true);
    try {
      const { booking, razorpay } = await bookingsApi.create({
        packageId: pkg._id,
        travelDate,
        passengers: passengers.map((p) => ({ ...p, age: Number(p.age) })),
        contact,
        notes,
      });

      await loadRazorpay();
      const payment = await openCheckout({
        keyId: razorpay.keyId,
        order: razorpay,
        prefill: { name: contact.name, email: contact.email, contact: contact.phone },
        name: "ViaTrip",
        description: pkg.title,
      });

      const confirmed = await bookingsApi.verify({
        bookingId: booking._id,
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      });

      navigate(`/booking/${confirmed._id}/confirmation`, {
        replace: true,
        state: { booking: confirmed, pkg },
      });
    } catch (err) {
      if (err?.message === "cancelled") {
        setError("Payment cancelled. You can try again from this page — your booking is on hold.");
      } else {
        setError(err.response?.data?.message || err.message || "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Booking"
        title="Complete your yatra booking"
        description="Four quick steps — and a secure Razorpay checkout at the end."
        crumbs={[
          { label: "Home", to: "/" },
          { label: "Packages", to: "/packages" },
          { label: pkg.title, to: `/packages/${slug}` },
          { label: "Book", to: `/book/${slug}` },
        ]}
      />

      <Section tone="cream" className="!pt-14 md:!pt-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:gap-10">
          <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(89,42,12,0.35)] sm:p-8">
            <Stepper steps={STEPS} current={step} />

            <div className="mt-8">
              {step === 0 && (
                <StepDate
                  travelDate={travelDate}
                  setTravelDate={setTravelDate}
                  minDate={minDate}
                />
              )}

              {step === 1 && (
                <StepPassengers
                  passengers={passengers}
                  updatePassenger={updatePassenger}
                  removePassenger={removePassenger}
                  addPassenger={addPassenger}
                />
              )}

              {step === 2 && (
                <StepContact contact={contact} setContact={setContact} notes={notes} setNotes={setNotes} />
              )}

              {step === 3 && (
                <StepReview
                  pkg={pkg}
                  travelDate={travelDate}
                  passengers={passengers}
                  contact={contact}
                  notes={notes}
                  onEdit={setStep}
                />
              )}
            </div>

            {error && (
              <p className="mt-6 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p>
            )}

            {/* Nav */}
            <div className="mt-8 flex items-center justify-between border-t border-cream-200 pt-6">
              <button
                type="button"
                onClick={goPrev}
                disabled={step === 0}
                className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-ink-500 transition-colors hover:text-ink-900 disabled:opacity-40"
              >
                <HiChevronLeft className="h-4 w-4" /> Back
              </button>

              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  disabled={!stepValid()}
                  onClick={goNext}
                  className="inline-flex items-center gap-1 rounded-full bg-saffron-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Continue <HiChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmAndPay}
                  className="inline-flex items-center gap-2 rounded-full bg-saffron-500 px-8 py-3 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 disabled:opacity-60"
                >
                  <HiOutlineShieldCheck className="h-5 w-5" />
                  {submitting ? "Opening secure checkout…" : "Confirm & Pay"}
                </button>
              )}
            </div>
          </div>

          <PriceSummary pkg={pkg} passengers={passengers.length} travelDate={travelDate} />
        </div>
      </Section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

function StepDate({ travelDate, setTravelDate, minDate }) {
  return (
    <div>
      <StepTitle title="Pick a travel date" subtitle="Choose the day you'd like your yatra to begin. Requests at least 3 days out for our team to prepare." />

      <label className="mt-8 block max-w-sm">
        <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Travel start date
        </span>
        <input
          type="date"
          min={minDate}
          value={travelDate}
          onChange={(e) => setTravelDate(e.target.value)}
          className={inputClass}
        />
      </label>
    </div>
  );
}

function StepPassengers({ passengers, updatePassenger, removePassenger, addPassenger }) {
  return (
    <div>
      <StepTitle title="Passenger details" subtitle="Please provide details as they appear on any government-issued ID." />

      <ul className="mt-8 space-y-4">
        {passengers.map((p, i) => (
          <li key={i} className="rounded-2xl border border-cream-200 bg-cream-50 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="font-heading text-sm font-bold text-ink-900">
                Passenger {i + 1}
              </p>
              {passengers.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePassenger(i)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  <HiOutlineTrash className="h-4 w-4" /> Remove
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <FieldWrapper label="Full name">
                <input
                  value={p.name}
                  onChange={(e) => updatePassenger(i, { name: e.target.value })}
                  className={inputClass}
                  placeholder="As on ID"
                />
              </FieldWrapper>
              <FieldWrapper label="Age">
                <input
                  type="number" min={0} max={120}
                  value={p.age}
                  onChange={(e) => updatePassenger(i, { age: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. 34"
                />
              </FieldWrapper>
              <FieldWrapper label="Gender">
                <select
                  value={p.gender}
                  onChange={(e) => updatePassenger(i, { gender: e.target.value })}
                  className={inputClass}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </FieldWrapper>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={addPassenger}
        disabled={passengers.length >= 20}
        className="mt-4 inline-flex items-center gap-1 rounded-full border border-cream-200 px-4 py-2 text-sm font-semibold text-ink-900 transition-colors hover:border-saffron-300 hover:text-saffron-600 disabled:opacity-50"
      >
        <HiPlus className="h-4 w-4" /> Add another passenger
      </button>
    </div>
  );
}

function StepContact({ contact, setContact, notes, setNotes }) {
  return (
    <div>
      <StepTitle title="Contact details" subtitle="Where our yatra manager should reach you before and during the trip." />

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <FieldWrapper label="Full name">
          <input
            value={contact.name}
            onChange={(e) => setContact({ ...contact, name: e.target.value })}
            className={inputClass}
            placeholder="Ram Sharma"
          />
        </FieldWrapper>
        <FieldWrapper label="Email">
          <input
            type="email"
            value={contact.email}
            onChange={(e) => setContact({ ...contact, email: e.target.value })}
            className={inputClass}
            placeholder="you@example.com"
          />
        </FieldWrapper>
        <FieldWrapper label="Phone / WhatsApp">
          <input
            type="tel"
            value={contact.phone}
            onChange={(e) => setContact({ ...contact, phone: e.target.value })}
            className={inputClass}
            placeholder="+91 98765 43210"
          />
        </FieldWrapper>
      </div>

      <FieldWrapper label="Special requests (optional)" className="mt-4">
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={`${inputClass} resize-none`}
          placeholder="Sattvic meals, ground-floor rooms, senior citizens travelling…"
        />
      </FieldWrapper>
    </div>
  );
}

function StepReview({ pkg, travelDate, passengers, contact, notes, onEdit }) {
  return (
    <div>
      <StepTitle title="Review your booking" subtitle="Please double-check everything before we open the secure checkout." />

      <div className="mt-8 space-y-4">
        <ReviewBlock title="Travel date" edit={() => onEdit(0)}>
          {new Date(travelDate).toLocaleDateString("en-IN", {
            weekday: "long", day: "numeric", month: "long", year: "numeric",
          })}
        </ReviewBlock>

        <ReviewBlock title={`Passengers · ${passengers.length}`} edit={() => onEdit(1)}>
          <ul className="space-y-1">
            {passengers.map((p, i) => (
              <li key={i}>
                {i + 1}. {p.name} · {p.age} yr · {p.gender}
              </li>
            ))}
          </ul>
        </ReviewBlock>

        <ReviewBlock title="Contact" edit={() => onEdit(2)}>
          {contact.name} · {contact.email} · {contact.phone}
          {notes && <p className="mt-2 text-xs italic text-ink-500">Notes: {notes}</p>}
        </ReviewBlock>
      </div>

      <p className="mt-6 flex items-start gap-2 rounded-2xl bg-cream-100 p-4 text-xs text-ink-500">
        <HiOutlineShieldCheck className="mt-0.5 h-5 w-5 flex-none text-saffron-500" />
        By clicking Confirm & Pay you agree to ViaTrip's booking terms and refund policy. Your payment is processed securely by Razorpay — we never see your card details.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Presentational bits
// ---------------------------------------------------------------------------

function StepTitle({ title, subtitle }) {
  return (
    <div>
      <h2 className="font-heading text-2xl font-bold text-ink-900 sm:text-3xl">{title}</h2>
      <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
    </div>
  );
}

function FieldWrapper({ label, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function ReviewBlock({ title, edit, children }) {
  return (
    <div className="rounded-2xl border border-cream-200 bg-cream-50 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-sm font-bold uppercase tracking-widest text-ink-500">
          {title}
        </h3>
        <button
          type="button"
          onClick={edit}
          className="text-xs font-semibold text-saffron-600 hover:text-saffron-700"
        >
          Edit
        </button>
      </div>
      <div className="mt-2 text-sm text-ink-900">{children}</div>
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-cream-200 bg-white px-4 py-3 text-sm font-medium text-ink-900 placeholder:text-ink-500/60 outline-none transition-colors focus:border-saffron-400 focus:ring-2 focus:ring-saffron-200";

function FullPageMessage({ children, tone }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-6 pt-28 text-center">
      <p className={tone === "error" ? "text-rose-700" : "text-ink-500"}>{children}</p>
    </div>
  );
}

export default Booking;
