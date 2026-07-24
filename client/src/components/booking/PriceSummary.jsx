import { HiOutlineClock, HiOutlineUserGroup, HiOutlineCalendar } from "react-icons/hi";

import { formatINR } from "../../utils/format";
import { useSite } from "../../context/SiteContext";

/**
 * Sticky booking summary shown on every wizard step.
 * All math is local — the server re-computes on booking creation (using the
 * same admin-configured tax rate) so a tampered client can't change the price.
 */
function PriceSummary({ pkg, passengers, travelDate }) {
  const site = useSite();
  const taxRate = (site.booking?.taxPercent ?? 5) / 100;
  const pax = Math.max(passengers, 1);
  const subtotal = pkg.price * pax;
  const taxes = Math.round(subtotal * taxRate);
  const total = subtotal + taxes;

  return (
    <aside className="lg:sticky lg:top-28 lg:h-fit">
      <div className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-[0_25px_60px_-30px_rgba(89,42,12,0.4)]">
        <img src={pkg.heroImageUrl || pkg.image} alt={pkg.title} className="h-40 w-full object-cover" />
        <div className="p-6">
          <h3 className="font-heading text-lg font-bold text-ink-900">{pkg.title}</h3>

          <ul className="mt-4 space-y-3 text-sm">
            <Row icon={<HiOutlineClock />} label="Duration" value={pkg.duration} />
            {travelDate && (
              <Row
                icon={<HiOutlineCalendar />}
                label="Travel date"
                value={new Date(travelDate).toLocaleDateString("en-IN", {
                  day: "numeric", month: "short", year: "numeric",
                })}
              />
            )}
            <Row icon={<HiOutlineUserGroup />} label="Passengers" value={`${pax}`} />
          </ul>

          <div className="mt-6 space-y-2 border-t border-cream-200 pt-5 text-sm">
            <Line label={`${formatINR(pkg.price)} × ${pax}`} value={formatINR(subtotal)} />
            <Line label="Taxes & fees" value={formatINR(taxes)} muted />
            <Line label="Total" value={formatINR(total)} bold />
          </div>

          <p className="mt-4 text-center text-[10px] uppercase tracking-widest text-ink-500">
            Secured by Razorpay · Free cancellation up to 15 days
          </p>
        </div>
      </div>
    </aside>
  );
}

function Row({ icon, label, value }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 text-saffron-500">{icon}</span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">{label}</p>
        <p className="font-medium text-ink-900">{value}</p>
      </div>
    </li>
  );
}

function Line({ label, value, bold, muted }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className={`text-sm ${muted ? "text-ink-500" : "text-ink-900"} ${bold ? "font-heading text-lg font-bold" : ""}`}>
        {label}
      </span>
      <span className={`${bold ? "font-heading text-lg font-bold text-ink-900" : muted ? "text-ink-500" : "text-ink-900"}`}>
        {value}
      </span>
    </div>
  );
}

export default PriceSummary;
