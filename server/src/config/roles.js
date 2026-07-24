/**
 * Role definitions and permission tiers — the single source of truth for
 * "who can do what". Route guards import these instead of hardcoding role
 * strings, so changing a policy is a one-line edit here.
 *
 * Responsibility model (per the ViaTrip master spec):
 *   - Website Manager owns EVERYTHING visible on the website (content).
 *   - Admin owns the BUSINESS: guide verification, bookings, users, refunds.
 *     Admin must NOT manage website content.
 */

export const ROLES = Object.freeze({
  USER: "user",
  GUIDE: "guide",
  MANAGER: "manager",
  ADMIN: "admin",
});

/**
 * WEBSITE_ROLES — manage everything visible on the site: packages, destinations,
 * gallery, FAQs, site content (hero/footer/navbar/SEO/contact), review
 * moderation. This is the Website Manager's domain. Admin is intentionally
 * excluded — admins do not manage website content.
 */
export const WEBSITE_ROLES = [ROLES.MANAGER];

/**
 * BUSINESS_ROLES — operational/administrative actions: guide verification &
 * approval, booking management, user management, refunds, complaints. Admin's
 * domain. Managers are excluded.
 */
export const BUSINESS_ROLES = [ROLES.ADMIN];

/**
 * STAFF_ROLES — either staff role; used for shared surfaces like the dashboard
 * overview where each sees the metrics relevant to them.
 */
export const STAFF_ROLES = [ROLES.MANAGER, ROLES.ADMIN];

// --- Backward-compatible aliases (existing route imports) ---
// Content routes historically imported CONTENT_ROLES; it now maps to the
// Website Manager tier. Admin-only business routes use ADMIN_ONLY.
export const CONTENT_ROLES = WEBSITE_ROLES;
export const ADMIN_ONLY = BUSINESS_ROLES;
