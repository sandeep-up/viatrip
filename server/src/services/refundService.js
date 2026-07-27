/**
 * Refund engine — decides what a cancelling customer gets back.
 *
 * The rules ("slabs") are configurable per package, with a site-wide default
 * as fallback, so staff can change the policy from the dashboard without a
 * deploy. All money is handled in whole rupees; the quote is deterministic and
 * pure, which keeps it safe to show as a preview AND reuse as the real
 * calculation at cancellation time.
 */
import SiteContent from "../models/SiteContent.js";

/** Whole days between now and the departure (negative once it has passed). */
export function daysUntil(date, from = new Date()) {
  const ms = new Date(date).getTime() - from.getTime();
  return Math.floor(ms / 86_400_000);
}

/**
 * Pick the slab that applies: the one with the LARGEST `daysBefore` that is
 * still <= how many days remain. Returns null when no slab matches (e.g. rules
 * exist but all require more notice than was given and there's no 0-day slab).
 */
export function resolveRule(rules, days) {
  const eligible = (rules || [])
    .filter((r) => days >= r.daysBefore)
    .sort((a, b) => b.daysBefore - a.daysBefore);
  return eligible[0] || null;
}

/**
 * Compute a refund quote for a booking.
 *
 * @param {Object} booking — needs priceSnapshot.total and travelDate
 * @param {Object} pkg     — may carry its own cancellationRules
 * @returns {Promise<{amountPaid, deduction, amountRefundable, policyLabel, daysBeforeDeparture, currency}>}
 */
export async function quoteRefund(booking, pkg) {
  const site = await SiteContent.getSingleton();

  // Package rules win; otherwise the site-wide default.
  const rules = pkg?.cancellationRules?.length
    ? pkg.cancellationRules
    : site.booking?.cancellationRules || [];

  const amountPaid = booking.priceSnapshot?.total ?? 0;
  const days = daysUntil(booking.travelDate);
  const rule = resolveRule(rules, days);

  // No matching slab ⇒ nothing is refundable. Being explicit here avoids
  // silently refunding everything when a policy is misconfigured.
  if (!rule) {
    return {
      amountPaid,
      deduction: amountPaid,
      amountRefundable: 0,
      policyLabel: "Outside the refundable window — this booking is non-refundable.",
      daysBeforeDeparture: days,
      currency: booking.priceSnapshot?.currency || "INR",
    };
  }

  let deduction =
    rule.deductionType === "percent"
      ? Math.round((amountPaid * rule.deductionValue) / 100)
      : rule.deductionValue;

  // Never keep more than was paid, never refund a negative amount.
  deduction = Math.max(0, Math.min(deduction, amountPaid));

  return {
    amountPaid,
    deduction,
    amountRefundable: amountPaid - deduction,
    policyLabel:
      rule.label ||
      (rule.deductionType === "percent"
        ? `${rule.deductionValue}% deducted for cancelling ${days} day(s) before departure`
        : `₹${rule.deductionValue} deducted for cancelling ${days} day(s) before departure`),
    daysBeforeDeparture: days,
    currency: booking.priceSnapshot?.currency || "INR",
  };
}
