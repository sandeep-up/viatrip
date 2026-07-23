/**
 * Small formatting helpers used across the site.
 */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(amount) {
  // Number.isNaN(amount) alone doesn't catch non-numeric input like the
  // string "On Request" — guard on typeof first so a bad data value renders
  // as blank instead of "₹NaN".
  if (amount == null || typeof amount !== "number" || Number.isNaN(amount)) return "";
  return inrFormatter.format(amount);
}
