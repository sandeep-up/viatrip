import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { HiOutlinePrinter, HiOutlineArrowLeft, HiOutlineLocationMarker } from "react-icons/hi";

import { bookingsApi } from "../../services/resourceService";
import { formatINR } from "../../utils/format";
import { useSite } from "../../context/SiteContext";

/**
 * Printable travel voucher for a confirmed booking. Fetches the server-built
 * voucher payload (which includes a QR code data URL) and lays it out for both
 * screen and print — the "Print / Save PDF" button opens the browser dialog
 * from which the traveller can save a PDF.
 */
function Voucher() {
  const { id } = useParams();
  const site = useSite();
  const [voucher, setVoucher] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    bookingsApi
      .voucher(id)
      .then(setVoucher)
      .catch((err) => setError(err.response?.data?.message || "Voucher not available yet."));
  }, [id]);

  if (error) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 pt-24 text-center">
        <p className="text-ink-500">{error}</p>
        <Link to="/dashboard" className="text-sm font-semibold text-saffron-600 hover:underline">
          Back to dashboard
        </Link>
      </div>
    );
  }
  if (!voucher) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-24 text-ink-500">
        Preparing your voucher…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 px-4 py-10 print:bg-white print:py-0">
      {/* Screen-only action bar */}
      <div className="mx-auto mb-6 flex max-w-2xl items-center justify-between print:hidden">
        <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
          <HiOutlineArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-saffron-500 px-6 py-3 text-sm font-semibold text-white hover:bg-saffron-600"
        >
          <HiOutlinePrinter className="h-5 w-5" /> Print / Save PDF
        </button>
      </div>

      {/* Voucher card */}
      <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)] print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-4 border-b border-cream-200 bg-gradient-to-br from-saffron-500 to-saffron-600 p-6 text-white sm:p-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/80">
              {site.brand?.name || "ViaTrip"} · Travel Voucher
            </p>
            <h1 className="mt-2 font-heading text-2xl font-bold">{voucher.package?.title || "Your yatra"}</h1>
            <p className="mt-1 text-sm text-white/85">
              Reference · <strong className="font-mono">{voucher.reference}</strong>
            </p>
          </div>
          {voucher.qr && (
            <img src={voucher.qr} alt="Booking QR" className="h-24 w-24 flex-none rounded-xl bg-white p-1.5" />
          )}
        </div>

        <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <Fact label="Travel date" value={voucher.travelDate
            ? new Date(voucher.travelDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
            : "—"} />
          <Fact label="Duration" value={voucher.package?.duration || "—"} />
          <Fact label="Passengers" value={`${voucher.passengers?.length ?? voucher.price?.passengers ?? "—"}`} />
          <Fact label="Amount paid" value={formatINR(voucher.price?.total)} />
          {voucher.roomPreference && <Fact label="Room" value={voucher.roomPreference} />}
          {voucher.mealPreference && <Fact label="Meal" value={voucher.mealPreference} />}
        </div>

        {voucher.pickupPoint && (
          <div className="mx-6 mb-6 rounded-2xl border border-cream-200 bg-cream-50 p-5 sm:mx-8">
            <p className="flex items-center gap-2 font-heading text-sm font-bold text-ink-900">
              <HiOutlineLocationMarker className="h-5 w-5 text-saffron-500" /> Boarding point
            </p>
            <p className="mt-2 text-sm text-ink-900">{voucher.pickupPoint.name}</p>
            <p className="text-xs text-ink-500">
              {voucher.pickupPoint.address || voucher.pickupPoint.city}
              {voucher.pickupPoint.reportingTime ? ` · Report by ${voucher.pickupPoint.reportingTime}` : ""}
            </p>
          </div>
        )}

        {voucher.passengers?.length > 0 && (
          <div className="mx-6 mb-6 sm:mx-8">
            <p className="mb-2 font-heading text-sm font-bold text-ink-900">Travellers</p>
            <ul className="space-y-1 text-sm text-ink-700">
              {voucher.passengers.map((p, i) => (
                <li key={i}>{i + 1}. {p.name} · {p.age} yr · {p.gender}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t border-cream-200 p-6 text-center text-[10px] uppercase tracking-widest text-ink-500 sm:p-8">
          Present this voucher (with the QR code) at your boarding point. Verify code · {voucher.verifyToken}
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-ink-900">{value}</p>
    </div>
  );
}

export default Voucher;
