import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  HiStar, HiLocationMarker, HiCheckCircle, HiOutlineClock, HiOutlineExclamation,
} from "react-icons/hi";

import Section from "../../components/ui/Section";
import Seo from "../../components/common/Seo";
import ReviewList from "../../components/reviews/ReviewList";

import useFetch from "../../hooks/useFetch";
import { useAuth } from "../../context/AuthContext";
import { hotelsApi, bookingsApi, reviewsApi } from "../../services/resourceService";
import { loadRazorpay, openCheckout } from "../../utils/razorpay";
import { formatINR } from "../../utils/format";

const iso = (d) => d.toISOString().slice(0, 10);
const TODAY = iso(new Date());
const TOMORROW = iso(new Date(Date.now() + 86_400_000));

/**
 * Hotel detail + booking.
 *
 * Dates arrive from the listing page via the query string when the traveller
 * searched with them; otherwise we default to tonight so the rate card is never
 * empty. Availability is re-fetched from the server whenever the range or room
 * count changes — the listing's numbers are a hint, this is the real check.
 */
function HotelDetail() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [range, setRange] = useState({
    checkIn: searchParams.get("checkIn") || TODAY,
    checkOut: searchParams.get("checkOut") || TOMORROW,
    guests: Number(searchParams.get("guests")) || 2,
    rooms: 1,
  });

  const [selectedRoom, setSelectedRoom] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: hotel, loading } = useFetch(() => hotelsApi.bySlug(slug), [slug]);
  const { data: hotelReviews, loading: reviewsLoading } = useFetch(
    () => reviewsApi.forHotel(slug),
    [slug]
  );

  const {
    data: avail,
    loading: availLoading,
    error: availError,
  } = useFetch(
    () =>
      hotelsApi.availability(slug, {
        checkIn: range.checkIn,
        checkOut: range.checkOut,
        guests: range.guests,
        rooms: range.rooms,
      }),
    [slug, range.checkIn, range.checkOut, range.guests, range.rooms]
  );

  // Auto-select the cheapest bookable room, but never fight a manual choice.
  useEffect(() => {
    if (!avail?.roomTypes?.length) return;
    setSelectedRoom((current) => {
      const stillValid = avail.roomTypes.some((r) => r.code === current && r.bookable);
      if (stillValid) return current;
      const cheapest = avail.roomTypes
        .filter((r) => r.bookable)
        .sort((a, b) => a.pricePerNight - b.pricePerNight)[0];
      return cheapest?.code || "";
    });
  }, [avail]);

  const room = useMemo(
    () => avail?.roomTypes?.find((r) => r.code === selectedRoom) || null,
    [avail, selectedRoom]
  );

  const updateRange = (key, value) => {
    setRange((prev) => {
      const next = { ...prev, [key]: value };
      // Keep check-out strictly after check-in.
      if (key === "checkIn" && next.checkOut <= value) {
        next.checkOut = iso(new Date(new Date(value).getTime() + 86_400_000));
      }
      return next;
    });
  };

  const handleBook = async () => {
    if (!user) {
      navigate("/login", { state: { from: `/hotels/${slug}` } });
      return;
    }
    if (!room) return;

    setError(""); setSubmitting(true);
    try {
      const { booking, razorpay } = await bookingsApi.createHotel({
        hotelId: hotel._id,
        roomCode: room.code,
        checkIn: range.checkIn,
        checkOut: range.checkOut,
        rooms: range.rooms,
        guests: range.guests,
        contact: { name: user.name, email: user.email, phone: user.phone || "" },
      });

      await loadRazorpay();
      const payment = await openCheckout({
        keyId: razorpay.keyId,
        order: razorpay,
        prefill: { name: user.name, email: user.email, contact: user.phone },
        name: "ViaTrip",
        description: `${hotel.name} · ${room.name}`,
      });

      const confirmed = await bookingsApi.verify({
        bookingId: booking._id,
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      });

      navigate(`/booking/${confirmed._id}/confirmation`, {
        replace: true,
        state: { booking: confirmed },
      });
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Could not complete the booking."
      );
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Section tone="cream">
        <p className="py-24 text-center text-ink-500">Loading stay…</p>
      </Section>
    );
  }

  if (!hotel) {
    return (
      <Section tone="cream">
        <div className="py-24 text-center">
          <p className="font-heading text-2xl font-bold text-ink-900">Hotel not found</p>
          <Link to="/hotels" className="mt-4 inline-block font-semibold text-saffron-600">
            ← Back to all stays
          </Link>
        </div>
      </Section>
    );
  }

  const nights = avail?.nights ?? 0;
  const taxHint = room ? Math.round(room.subtotal * 0.05) : 0;

  return (
    <>
      <Seo title={`${hotel.name} — ${hotel.city}`} description={hotel.summary} />

      {/* --- Gallery --- */}
      <div className="grid gap-2 bg-cream-100 p-2 md:grid-cols-4 md:grid-rows-2">
        <div className="md:col-span-2 md:row-span-2">
          <img
            src={hotel.heroImageUrl}
            alt={hotel.name}
            className="h-64 w-full rounded-2xl object-cover md:h-full"
          />
        </div>
        {(hotel.galleryImageUrls || []).slice(0, 4).map((url, i) => (
          <img
            key={i}
            src={url}
            alt={`${hotel.name} ${i + 1}`}
            loading="lazy"
            className="hidden h-full w-full rounded-2xl object-cover md:block"
          />
        ))}
      </div>

      <Section tone="cream" className="!pt-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          {/* --- Left: details --- */}
          <div>
            <div className="flex items-center gap-1 text-saffron-500">
              {Array.from({ length: hotel.starRating || 0 }).map((_, i) => (
                <HiStar key={i} className="h-4 w-4" />
              ))}
            </div>
            <h1 className="mt-2 font-heading text-3xl font-bold text-ink-900 md:text-4xl">
              {hotel.name}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-500">
              <HiLocationMarker className="h-4 w-4" /> {hotel.address}, {hotel.city}, {hotel.state}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {hotel.pureVegOnly && <Badge tone="emerald">Pure veg kitchen</Badge>}
              {hotel.sattvicFoodAvailable && <Badge tone="emerald">Sattvic meals</Badge>}
              {hotel.walkingDistanceToTemple && <Badge tone="saffron">Walk to temple</Badge>}
              {hotel.templeShuttleAvailable && <Badge tone="saffron">Temple shuttle</Badge>}
              {(hotel.tags || []).map((t) => <Badge key={t}>{t}</Badge>)}
            </div>

            <p className="mt-6 text-ink-500">{hotel.summary}</p>
            {hotel.description && (
              <p className="mt-3 whitespace-pre-line text-ink-500">{hotel.description}</p>
            )}

            {hotel.nearby?.length > 0 && (
              <Block title="What's nearby">
                <ul className="grid gap-2 sm:grid-cols-2">
                  {hotel.nearby.map((n) => (
                    <li key={n.name} className="flex justify-between rounded-xl bg-white px-4 py-2.5 text-sm">
                      <span className="text-ink-900">{n.name}</span>
                      <span className="font-semibold text-ink-500">{n.distanceKm} km</span>
                    </li>
                  ))}
                </ul>
              </Block>
            )}

            {hotel.amenities?.length > 0 && (
              <Block title="Amenities">
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {hotel.amenities.map((a) => (
                    <li key={a} className="flex items-center gap-2 text-sm text-ink-500">
                      <HiCheckCircle className="h-4 w-4 shrink-0 text-emerald-600" /> {a}
                    </li>
                  ))}
                </ul>
              </Block>
            )}

            {/* --- Rooms --- */}
            <Block title="Choose your room">
              {availError && (
                <p className="rounded-xl bg-rose-500/10 p-4 text-sm text-rose-700">
                  Could not load availability for these dates.
                </p>
              )}
              {availLoading ? (
                <p className="text-sm text-ink-500">Checking availability…</p>
              ) : (
                <div className="space-y-3">
                  {(avail?.roomTypes || []).map((r) => (
                    <RoomRow
                      key={r.code}
                      room={r}
                      nights={nights}
                      selected={selectedRoom === r.code}
                      onSelect={() => setSelectedRoom(r.code)}
                    />
                  ))}
                  {avail?.roomTypes?.length === 0 && (
                    <p className="text-sm text-ink-500">No rooms configured for this property yet.</p>
                  )}
                </div>
              )}
            </Block>

            <ReviewList reviews={hotelReviews} loading={reviewsLoading} title="Guest reviews" />

            <Block title="Policies">
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoTile icon={<HiOutlineClock />} label="Check-in" value={hotel.checkInTime} />
                <InfoTile icon={<HiOutlineClock />} label="Check-out" value={hotel.checkOutTime} />
              </div>
              {hotel.cancellationPolicy && (
                <p className="mt-4 rounded-xl bg-white p-4 text-sm text-ink-500">
                  {hotel.cancellationPolicy}
                </p>
              )}
              {hotel.houseRules?.length > 0 && (
                <ul className="mt-4 space-y-1.5">
                  {hotel.houseRules.map((r) => (
                    <li key={r} className="text-sm text-ink-500">· {r}</li>
                  ))}
                </ul>
              )}
            </Block>
          </div>

          {/* --- Right: booking widget --- */}
          <aside className="lg:sticky lg:top-28 lg:h-fit">
            <div className="rounded-3xl border border-cream-200 bg-white p-6 shadow-[0_15px_40px_-25px_rgba(89,42,12,0.3)]">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                From
              </p>
              <p className="font-heading text-2xl font-bold text-ink-900">
                {formatINR(hotel.startingPrice)}
                <span className="text-sm font-normal text-ink-500"> / night</span>
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <DateInput
                  label="Check in"
                  min={TODAY}
                  value={range.checkIn}
                  onChange={(v) => updateRange("checkIn", v)}
                />
                <DateInput
                  label="Check out"
                  min={range.checkIn}
                  value={range.checkOut}
                  onChange={(v) => updateRange("checkOut", v)}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <Counter
                  label="Rooms"
                  value={range.rooms}
                  min={1}
                  max={10}
                  onChange={(v) => setRange((p) => ({ ...p, rooms: v }))}
                />
                <Counter
                  label="Guests"
                  value={range.guests}
                  min={1}
                  max={40}
                  onChange={(v) => setRange((p) => ({ ...p, guests: v }))}
                />
              </div>

              {room ? (
                <div className="mt-5 space-y-2 border-t border-cream-200 pt-4 text-sm">
                  <p className="font-semibold text-ink-900">{room.name}</p>
                  <Line
                    label={`${formatINR(room.pricePerNight)} × ${nights} night${nights > 1 ? "s" : ""} × ${range.rooms} room${range.rooms > 1 ? "s" : ""}`}
                    value={formatINR(room.subtotal)}
                  />
                  <Line label="Taxes & fees (est.)" value={formatINR(taxHint)} />
                  <div className="border-t border-cream-200 pt-2">
                    <Line label="Total" value={formatINR(room.subtotal + taxHint)} bold />
                  </div>
                  <p className="text-[10px] text-ink-500">
                    Final tax is confirmed at checkout.
                  </p>
                </div>
              ) : (
                <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  <HiOutlineExclamation className="h-4 w-4 shrink-0" />
                  {availLoading
                    ? "Checking availability…"
                    : "No room fits these dates and guest count. Try different dates or fewer guests."}
                </p>
              )}

              {error && (
                <p className="mt-4 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{error}</p>
              )}

              <button
                type="button"
                disabled={!room || submitting}
                onClick={handleBook}
                className="mt-5 w-full rounded-full bg-saffron-500 py-3.5 font-heading text-sm font-bold text-white transition-colors hover:bg-saffron-600 disabled:opacity-50"
              >
                {submitting ? "Processing…" : user ? "Book now" : "Sign in to book"}
              </button>

              <p className="mt-3 text-center text-[10px] text-ink-500">
                You won't be charged until you confirm on the payment screen.
              </p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}

/* ---------- small presentational pieces ---------- */

function RoomRow({ room, nights, selected, onSelect }) {
  const disabled = !room.bookable;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      className={`w-full rounded-2xl border p-4 text-left transition-colors ${
        selected
          ? "border-saffron-500 bg-saffron-500/5"
          : "border-cream-200 bg-white hover:border-saffron-300"
      } ${disabled ? "cursor-not-allowed opacity-55" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-base font-bold text-ink-900">{room.name}</p>
          <p className="mt-0.5 text-xs text-ink-500">
            Sleeps {room.maxOccupancy}
            {room.bedType && ` · ${room.bedType}`}
            {room.sizeSqft ? ` · ${room.sizeSqft} sq ft` : ""}
          </p>
          {room.breakfastIncluded && (
            <p className="mt-1 text-xs font-semibold text-emerald-700">Breakfast included</p>
          )}
          {room.description && (
            <p className="mt-1.5 line-clamp-2 text-xs text-ink-500">{room.description}</p>
          )}
        </div>

        <div className="text-right">
          <p className="font-heading text-lg font-bold text-ink-900">
            {formatINR(room.pricePerNight)}
          </p>
          <p className="text-[10px] text-ink-500">per night</p>
          {nights > 0 && (
            <p className="mt-1 text-[10px] text-ink-500">{formatINR(room.subtotal)} total</p>
          )}
        </div>
      </div>

      <p className="mt-3 text-[11px] font-semibold">
        {!room.fitsGuests ? (
          <span className="text-amber-700">Too small for your group — add rooms</span>
        ) : room.roomsAvailable === 0 ? (
          <span className="text-rose-600">Sold out for these dates</span>
        ) : room.roomsAvailable <= 3 ? (
          <span className="text-rose-600">Only {room.roomsAvailable} left</span>
        ) : (
          <span className="text-emerald-700">{room.roomsAvailable} rooms available</span>
        )}
      </p>
    </button>
  );
}

function Block({ title, children }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 font-heading text-xl font-bold text-ink-900">{title}</h2>
      {children}
    </section>
  );
}

function Badge({ children, tone }) {
  const tones = {
    emerald: "bg-emerald-500/10 text-emerald-700",
    saffron: "bg-saffron-500/10 text-saffron-700",
  };
  return (
    <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${tones[tone] || "bg-cream-100 text-ink-500"}`}>
      {children}
    </span>
  );
}

function InfoTile({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white p-4">
      <span className="text-lg text-saffron-600">{icon}</span>
      <div>
        <p className="text-[10px] uppercase tracking-widest text-ink-500">{label}</p>
        <p className="text-sm font-semibold text-ink-900">{value}</p>
      </div>
    </div>
  );
}

function DateInput({ label, value, min, onChange }) {
  return (
    <label className="block rounded-xl bg-cream-50 px-3 py-2.5">
      <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      <input
        type="date"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent text-sm font-medium text-ink-900 outline-none"
      />
    </label>
  );
}

function Counter({ label, value, min, max, onChange }) {
  return (
    <div className="rounded-xl bg-cream-50 px-3 py-2.5">
      <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
      </span>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          className="h-6 w-6 rounded-full border border-cream-200 bg-white text-sm font-bold text-ink-900 disabled:opacity-40"
          disabled={value <= min}
        >
          −
        </button>
        <span className="text-sm font-semibold text-ink-900">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          className="h-6 w-6 rounded-full border border-cream-200 bg-white text-sm font-bold text-ink-900 disabled:opacity-40"
          disabled={value >= max}
        >
          +
        </button>
      </div>
    </div>
  );
}

function Line({ label, value, bold }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className={bold ? "font-heading font-bold text-ink-900" : "text-ink-500"}>{label}</span>
      <span className={bold ? "font-heading text-lg font-bold text-ink-900" : "text-ink-900"}>
        {value}
      </span>
    </div>
  );
}

export default HotelDetail;
