import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineTicket,
  HiOutlineCollection,
  HiOutlineLocationMarker,
  HiOutlineMail,
  HiOutlineStar,
  HiOutlinePhotograph,
  HiOutlineQuestionMarkCircle,
  HiOutlineAdjustments,
  HiOutlineIdentification,
  HiOutlineCalendar,
  HiOutlineMap,
  HiOutlineTag,
  HiOutlineReceiptRefund,
  HiOutlineOfficeBuilding,
  HiOutlineLogout,
  HiMenu,
  HiX,
} from "react-icons/hi";

import ScrollToTop from "../components/common/ScrollToTop";
import { useAuth } from "../context/AuthContext";
import site from "../config/site";

/**
 * Admin shell.
 *
 * Distinct from the public MainLayout — dark, dense, tool-focused, with a
 * persistent sidebar on desktop and a slide-in drawer on mobile. Public
 * navbar & footer are intentionally omitted so admins never confuse the
 * two contexts.
 */
// Each item lists the roles allowed to see it.
//   manager → website content   ·   admin → business/guide operations
const nav = [
  { to: "/admin",              label: "Overview",     icon: HiOutlineHome,           end: true, roles: ["manager", "admin"] },

  // --- Website Manager (content) ---
  { to: "/admin/packages",     label: "Packages",     icon: HiOutlineCollection,          roles: ["manager"] },
  { to: "/admin/destinations", label: "Destinations", icon: HiOutlineLocationMarker,      roles: ["manager"] },
  { to: "/admin/departures",   label: "Departures",   icon: HiOutlineCalendar,            roles: ["manager"] },
  { to: "/admin/pickup-points",label: "Pickup Points",icon: HiOutlineMap,                 roles: ["manager"] },
  { to: "/admin/coupons",      label: "Coupons",      icon: HiOutlineTag,                 roles: ["manager"] },
  { to: "/admin/gallery",      label: "Gallery",      icon: HiOutlinePhotograph,          roles: ["manager"] },
  { to: "/admin/faqs",         label: "FAQs",         icon: HiOutlineQuestionMarkCircle,  roles: ["manager"] },
  { to: "/admin/reviews",      label: "Reviews",      icon: HiOutlineStar,                roles: ["manager"] },
  { to: "/admin/site-content", label: "Site Content", icon: HiOutlineAdjustments,         roles: ["manager"] },

  // --- Admin (business) ---
  { to: "/admin/bookings",     label: "Bookings",     icon: HiOutlineTicket,          roles: ["admin"] },
  { to: "/admin/refunds",      label: "Refunds",      icon: HiOutlineReceiptRefund,   roles: ["admin"] },
  { to: "/admin/hotels",       label: "Hotels",       icon: HiOutlineOfficeBuilding,  roles: ["manager"] },
  { to: "/admin/guides",       label: "Guides",       icon: HiOutlineIdentification,  roles: ["admin"] },
  { to: "/admin/users",        label: "Users",        icon: HiOutlineUsers,           roles: ["admin"] },
  { to: "/admin/inbox",        label: "Complaints",   icon: HiOutlineMail,            roles: ["admin"] },
];

function AdminLayout() {
  const { user, signOut } = useAuth();
  const [openDrawer, setOpenDrawer] = useState(false);
  const location = useLocation();

  const visibleNav = nav.filter((n) => n.roles.includes(user?.role));

  return (
    <div className="min-h-screen bg-cream-50 text-ink-900">
      <ScrollToTop />

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-ink-900/10 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpenDrawer(true)}
          aria-label="Open menu"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-ink-900/10"
        >
          <HiMenu className="h-5 w-5" />
        </button>
        <span className="font-heading text-lg font-bold text-saffron-600">
          {site.name} <span className="ml-1 text-xs uppercase tracking-widest text-ink-500">Admin</span>
        </span>
        <Link
          to="/"
          className="text-[10px] font-semibold uppercase tracking-widest text-ink-500"
        >
          Site ↗
        </Link>
      </header>

      <div className="mx-auto flex max-w-[1400px]">
        {/* Sidebar — desktop */}
        <Sidebar
          user={user}
          signOut={signOut}
          location={location}
          items={visibleNav}
          className="hidden lg:flex"
        />

        {/* Drawer — mobile */}
        {openDrawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-ink-900/60 backdrop-blur"
              onClick={() => setOpenDrawer(false)}
            />
            <div className="absolute inset-y-0 left-0 w-[80%] max-w-xs bg-ink-900 text-cream-100 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <span className="font-heading text-lg font-bold text-white">Admin</span>
                <button
                  type="button"
                  onClick={() => setOpenDrawer(false)}
                  aria-label="Close menu"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white"
                >
                  <HiX className="h-5 w-5" />
                </button>
              </div>
              <Sidebar
                user={user}
                signOut={signOut}
                location={location}
                items={visibleNav}
                onNavigate={() => setOpenDrawer(false)}
                variant="drawer"
              />
            </div>
          </div>
        )}

        {/* Main pane */}
        <main className="min-h-screen flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function Sidebar({ user, signOut, items = nav, onNavigate, variant = "sticky", className = "" }) {
  return (
    <aside
      className={`${className} h-screen ${
        variant === "sticky" ? "sticky top-0 w-64 shrink-0" : "block"
      } flex-col bg-ink-900 text-cream-100`}
    >
      {variant === "sticky" && (
        <div className="border-b border-white/10 px-6 py-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="font-heading text-xl font-bold text-white">{site.name}</span>
            <span className="text-[10px] uppercase tracking-widest text-cream-100/70">Admin</span>
          </Link>
        </div>
      )}

      <nav className="flex-1 space-y-1 px-3 py-5">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-saffron-500 text-white shadow-[0_10px_30px_-10px_rgba(231,120,23,0.5)]"
                  : "text-cream-100/80 hover:bg-white/[0.06] hover:text-white"
              }`
            }
          >
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 font-heading text-sm font-bold text-white">
            {user?.name?.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[10px] uppercase tracking-widest text-cream-100/60">
              {user?.role === "manager" ? "Website Manager" : "Administrator"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={signOut}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 py-2 text-xs font-semibold text-cream-100 transition-colors hover:border-rose-400/60 hover:text-rose-300"
        >
          <HiOutlineLogout className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );
}

export default AdminLayout;
