import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Navigate } from "react-router-dom";
import { HiChevronLeft, HiChevronRight, HiOutlineTrash, HiPlus, HiOutlineShieldCheck, HiOutlineLocationMarker, HiOutlineTicket, HiCheckCircle } from "react-icons/hi";

import PageHeader from "../../components/common/PageHeader";
import Section from "../../components/ui/Section";
import Stepper from "../../components/booking/Stepper";
import PriceSummary from "../../components/booking/PriceSummary";

import { useAuth } from "../../context/AuthContext";
import { useSite } from "../../context/SiteContext";
import { packagesApi, bookingsApi, slotsApi, couponsApi } from "../../services/resourceService";
import { loadRazorpay, openCheckout } from "../../utils/razorpay";
import { formatINR } from "../../utils/format";
import { Link } from "react-router-dom";
import { HiOutlineBadgeCheck } from "react-icons/hi";

/**
 * 4-step booking wizard.
 *
 * Steps: 1 Departure · 2 Passengers · 3 Contact & preferences · 4 Review + Pay
 *
 * Step 1 lets the traveller pick a scheduled departure (slot) with live seat
 * availability and a boarding point; packages without departures fall back to a
 * free travel-date input. The final step applies an optional coupon, calls
 * POST /bookings, opens Razorpay Checkout, then POST /bookings/verify.
 */
const STEPS = [
  { key: "departure",  label: "Departure" },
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
  const [slots, setSlots] = useState(null); // null = loading, [] = none
  const [loadError, setLoadError] = useState("");

  const [step, setStep] = useState(0);

  // Departure selection: either a scheduled slot or a free date (fallback).
  const [slotId, setSlotId] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [pickupPointId, setPickupPointId] = useState("");

  const [passengers, setPassengers] = useState([
    { name: user?.name || "", age: "", gender: "male" },
  ]);
  const [contact, setContact] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [emergency, setEmergency] = useState({ name: "", phone: "", relation: "" });
  const [roomPreference, setRoomPreference] = useState("");
  const [mealPreference, setMealPreference] = useState("");
  const [notes, setNotes] = useState("");

  // Coupon: { code, applied: {code, discount} | null, error, checking }
  const [coupon, setCoupon] = useState({ code: "", applied: null, error: "", checking: false });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Fetch package + its departures.
  useEffect(() => {
    let cancelled = false;
    packagesApi
      .bySlug(slug)
      .then((data) => {
        if (cancelled) return;
        setPkg(data);
        // Sensible defaults for preferences from the package's own options.
        setRoomPreference(data.roomOptions?.[0] || "");
        setMealPreference(data.mealOptions?.[0] || "");
      })
      .catch((err) =>
        setLoadError(err.response?.data?.message || "Could not load package")
      );
    slotsApi
      .forPackage(slug)
      .then((list) => { if (!cancelled) setSlots(list || []); })
      .catch(() => { if (!cancelled) setSlots([]); });
    return () => { cancelled = true; };
  }, [slug]);

  const minDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3); // require at least 3 days lead time
    return d.toISOString().slice(0, 10);
  }, []);

  const selectedSlot = useMemo(
    () => (slots || []).find((s) => s._id === slotId) || null,
    [slots, slotId]
  );

  // Per-person price honours a departure's override, else the package price.
  const pricePerPerson = selectedSlot?.priceOverride ?? pkg?.price ?? 0;

  // Boarding options: departure-specific list if present, else package-level.
  const pickupOptions = useMemo(() => {
    if (selectedSlot?.pickupPoints?.length) return selectedSlot.pickupPoints;
    return pkg?.pickupPoints || [];
  }, [selectedSlot, pkg]);

  // Any change that moves the price invalidates a previously-applied coupon.
  useEffect(() => {
    setCoupon((c) => (c.applied ? { ...c, applied: null } : c));
  }, [slotId, passengers.length]);

  // A departure may offer a narrower set of boarding points than the package,
  // so drop a selection the newly-chosen departure doesn't support.
  useEffect(() => {
    setPickupPointId((current) =>
      current && !pickupOptions.some((p) => p._id === current) ? "" : current
    );
  }, [pickupOptions]);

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

  const hasSlots = (slots?.length || 0) > 0;
  const effectiveTravelDate = selectedSlot ? selectedSlot.date : travelDate;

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

  // ---- Coupon ------------------------------------------------------------
  const applyCoupon = async () => {
    const code = coupon.code.trim();
    if (!code) return;
    setCoupon((c) => ({ ...c, checking: true, error: "" }));
    try {
      const res = await couponsApi.validate({
        code,
        packageId: pkg._id,
        subtotal: pricePerPerson * passengers.length,
      });
      setCoupon((c) => ({ ...c, checking: false, error: "", applied: res }));
    } catch (err) {
      setCoupon((c) => ({
        ...c,
        checking: false,
        applied: null,
        error: err.response?.data?.message || "That coupon isn't valid.",
      }));
    }
  };
  const clearCoupon = () =>
    setCoupon({ code: "", applied: null, error: "", checking: false });

  // ---- Step validators ---------------------------------------------------
  const stepValid = () => {
    if (step === 0) {
      const dateOk = hasSlots ? Boolean(slotId) : Boolean(travelDate) && travelDate >= minDate;
      const pickupOk = pickupOptions.length === 0 || Boolean(pickupPointId);
      return dateOk && pickupOk;
    }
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
        ...(slotId ? { slotId } : { travelDate }),
        passengers: passengers.map((p) => ({ ...p, age: Number(p.age) })),
        contact,
        emergencyContact: emergency,
        pickupPointId: pickupPointId || undefined,
        roomPreference,
        mealPreference,
        couponCode: coupon.applied?.code || undefined,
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
                <StepDeparture
                  hasSlots={hasSlots}
                  slots={slots}
                  slotId={slotId}
                  setSlotId={setSlotId}
                  travelDate={travelDate}
                  setTravelDate={setTravelDate}
                  minDate={minDate}
                  pickupOptions={pickupOptions}
                  pickupPointId={pickupPointId}
                  setPickupPointId={setPickupPointId}
                  pricePerPerson={pricePerPerson}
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
                <StepContact
                  contact={contact}
                  setContact={setContact}
                  emergency={emergency}
                  setEmergency={setEmergency}
                  roomPreference={roomPreference}
                  setRoomPreference={setRoomPreference}
                  mealPreference={mealPreference}
                  setMealPreference={setMealPreference}
                  roomOptions={pkg.roomOptions || []}
                  mealOptions={pkg.mealOptions || []}
                  notes={notes}
                  setNotes={setNotes}
                />
              )}

              {step === 3 && (
                <StepReview
                  pkg={pkg}
                  travelDate={effectiveTravelDate}
                  passengers={passengers}
                  contact={contact}
                  emergency={emergency}
                  roomPreference={roomPreference}
                  mealPreference={mealPreference}
                  pickup={pickupOptions.find((p) => p._id === pickupPointId)}
                  notes={notes}
                  coupon={coupon}
                  setCoupon={setCoupon}
                  applyCoupon={applyCoupon}
                  clearCoupon={clearCoupon}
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

          <PriceSummary
            pkg={pkg}
            passengers={passengers.length}
            travelDate={effectiveTravelDate}
            pricePerPerson={pricePerPerson}
            discount={coupon.applied?.discount || 0}
          />
        </div>
      </Section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

function StepDeparture({
  hasSlots, slots, slotId, setSlotId, travelDate, setTravelDate, minDate,
  pickupOptions, pickupPointId, setPickupPointId, pricePerPerson,
}) {
  return (
    <div>
      <StepTitle
        title="Choose your departure"
        subtitle={hasSlots
          ? "Pick a scheduled departure with confirmed seats, then your boarding point."
          : "Choose the day you'd like your yatra to begin — at least 3 days out."}
      />

      {slots === null ? (
        <p className="mt-8 text-sm text-ink-500">Loading departures…</p>
      ) : hasSlots ? (
        <ul className="mt-8 space-y-3">
          {slots.map((s) => {
            const active = s._id === slotId;
            const price = s.priceOverride ?? pricePerPerson;
            return (
              <li key={s._id}>
                <button
                  type="button"
                  onClick={() => setSlotId(s._id)}
                  className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all sm:p-5 ${
                    active
                      ? "border-saffron-400 bg-saffron-50 ring-2 ring-saffron-200"
                      : "border-cream-200 bg-cream-50 hover:border-saffron-300"
                  }`}
                >
                  <div>
                    <p className="font-heading text-sm font-bold text-ink-900">
                      {new Date(s.date).toLocaleDateString("en-IN", {
                        weekday: "long", day: "numeric", month: "long", year: "numeric",
                      })}
                    </p>
                    <p className={`mt-1 text-xs font-semibold ${s.seatsAvailable <= 5 ? "text-rose-600" : "text-emerald-600"}`}>
                      {s.seatsAvailable <= 5
                        ? `Only ${s.seatsAvailable} seat${s.seatsAvailable === 1 ? "" : "s"} left`
                        : `${s.seatsAvailable} seats available`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-heading text-sm font-bold text-ink-900">
                      {formatINR(price)}
                    </span>
                    {active && <HiCheckCircle className="h-6 w-6 text-saffron-500" />}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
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
      )}

      {pickupOptions.length > 0 && (
        <div className="mt-8">
          <p className="mb-3 flex items-center gap-2 font-heading text-sm font-bold text-ink-900">
            <HiOutlineLocationMarker className="h-5 w-5 text-saffron-500" /> Boarding point
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {pickupOptions.map((p) => {
              const active = p._id === pickupPointId;
              return (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => setPickupPointId(p._id)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? "border-saffron-400 bg-saffron-50 ring-2 ring-saffron-200"
                      : "border-cream-200 bg-cream-50 hover:border-saffron-300"
                  }`}
                >
                  <p className="text-sm font-semibold text-ink-900">{p.name}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {p.city}{p.reportingTime ? ` · Report by ${p.reportingTime}` : ""}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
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

function StepContact({
  contact, setContact, emergency, setEmergency,
  roomPreference, setRoomPreference, mealPreference, setMealPreference,
  roomOptions, mealOptions, notes, setNotes,
}) {
  return (
    <div>
      <StepTitle title="Contact & preferences" subtitle="Where our yatra manager should reach you — plus your stay preferences." />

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

      {(roomOptions.length > 0 || mealOptions.length > 0) && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {roomOptions.length > 0 && (
            <FieldWrapper label="Room preference">
              <select value={roomPreference} onChange={(e) => setRoomPreference(e.target.value)} className={inputClass}>
                {roomOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </FieldWrapper>
          )}
          {mealOptions.length > 0 && (
            <FieldWrapper label="Meal preference">
              <select value={mealPreference} onChange={(e) => setMealPreference(e.target.value)} className={inputClass}>
                {mealOptions.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </FieldWrapper>
          )}
        </div>
      )}

      <p className="mt-8 mb-3 font-heading text-sm font-bold text-ink-900">Emergency contact (optional)</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <FieldWrapper label="Name">
          <input value={emergency.name} onChange={(e) => setEmergency({ ...emergency, name: e.target.value })} className={inputClass} placeholder="Contact name" />
        </FieldWrapper>
        <FieldWrapper label="Phone">
          <input type="tel" value={emergency.phone} onChange={(e) => setEmergency({ ...emergency, phone: e.target.value })} className={inputClass} placeholder="+91 …" />
        </FieldWrapper>
        <FieldWrapper label="Relation">
          <input value={emergency.relation} onChange={(e) => setEmergency({ ...emergency, relation: e.target.value })} className={inputClass} placeholder="e.g. Spouse" />
        </FieldWrapper>
      </div>

      <FieldWrapper label="Special requests (optional)" className="mt-4">
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={`${inputClass} resize-none`}
          placeholder="Sattvic meals, ground-floor rooms, senior citizens travelling…"
        />
      </FieldWrapper>
    </div>
  );
}

function StepReview({
  pkg, travelDate, passengers, contact, emergency, roomPreference, mealPreference,
  pickup, notes, coupon, setCoupon, applyCoupon, clearCoupon, onEdit,
}) {
  return (
    <div>
      <StepTitle title="Review your booking" subtitle="Please double-check everything before we open the secure checkout." />

      <div className="mt-8 space-y-4">
        <ReviewBlock title="Travel date" edit={() => onEdit(0)}>
          {travelDate
            ? new Date(travelDate).toLocaleDateString("en-IN", {
                weekday: "long", day: "numeric", month: "long", year: "numeric",
              })
            : "—"}
          {pickup && <p className="mt-1 text-xs text-ink-500">Boarding · {pickup.name}, {pickup.city}</p>}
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

        <ReviewBlock title="Contact & preferences" edit={() => onEdit(2)}>
          {contact.name} · {contact.email} · {contact.phone}
          <p className="mt-1 text-xs text-ink-500">
            {roomPreference && `Room: ${roomPreference}`}
            {roomPreference && mealPreference && " · "}
            {mealPreference && `Meal: ${mealPreference}`}
          </p>
          {emergency.name && (
            <p className="mt-1 text-xs text-ink-500">
              Emergency: {emergency.name} ({emergency.relation || "—"}) · {emergency.phone}
            </p>
          )}
          {notes && <p className="mt-2 text-xs italic text-ink-500">Notes: {notes}</p>}
        </ReviewBlock>

        {/* Coupon */}
        <div className="rounded-2xl border border-cream-200 bg-cream-50 p-5">
          <h3 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-widest text-ink-500">
            <HiOutlineTicket className="h-4 w-4" /> Have a coupon?
          </h3>
          {coupon.applied ? (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-500/10 p-3">
              <p className="text-sm font-semibold text-emerald-700">
                {coupon.applied.code} applied — you save {formatINR(coupon.applied.discount)}
              </p>
              <button type="button" onClick={clearCoupon} className="text-xs font-semibold text-rose-600 hover:text-rose-700">
                Remove
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <input
                value={coupon.code}
                onChange={(e) => setCoupon((c) => ({ ...c, code: e.target.value.toUpperCase(), error: "" }))}
                placeholder="Enter code"
                className={`${inputClass} uppercase`}
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={coupon.checking || !coupon.code.trim()}
                className="whitespace-nowrap rounded-xl bg-ink-900 px-5 py-3 text-sm font-semibold text-white hover:bg-ink-800 disabled:opacity-50"
              >
                {coupon.checking ? "Checking…" : "Apply"}
              </button>
            </div>
          )}
          {coupon.error && <p className="mt-2 text-xs text-rose-600">{coupon.error}</p>}
        </div>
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
