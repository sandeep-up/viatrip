/**
 * Role definitions and permission tiers — the single source of truth for
 * "who can do what". Route guards import these instead of hardcoding role
 * strings, so changing a policy is a one-line edit here.
 */

export const ROLES = Object.freeze({
  USER: "user",
  GUIDE: "guide",
  MANAGER: "manager",
  ADMIN: "admin",
});

/**
 * CONTENT_ROLES — can manage website content: packages, destinations, gallery,
 * FAQs, site content, review moderation, bookings (view + status), inbox,
 * uploads, dashboard stats. Both managers and admins.
 */
export const CONTENT_ROLES = [ROLES.ADMIN, ROLES.MANAGER];

/**
 * ADMIN_ONLY — sensitive operations reserved for admins: changing user
 * roles/status, approving or rejecting guide applications, creating managers.
 */
export const ADMIN_ONLY = [ROLES.ADMIN];
