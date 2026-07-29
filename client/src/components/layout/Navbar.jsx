import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { HiMenu, HiX } from "react-icons/hi";

import fallbackNavigation, { authAction, primaryAction } from "../../constants/navigation";
import { useSite } from "../../context/SiteContext";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "./NotificationBell";

function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { user } = useAuth();
  const site = useSite();
  const brand = site.brand || {};
  // Manager-editable menu. Falls back to the built-in list if it's ever empty,
  // so clearing it in the dashboard can't leave the site with no navigation.
  const navigation = site.navigation?.length ? site.navigation : fallbackNavigation;

  // Each role has its own home base.
  const dashboardPath =
    user?.role === "admin" || user?.role === "manager"
      ? "/admin"
      : user?.role === "guide"
      ? "/guide"
      : "/dashboard";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on route change.
  useEffect(() => setOpen(false), [location.pathname]);

  // Lock body scroll while mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const shellClasses = scrolled
    ? "bg-white/90 backdrop-blur-md shadow-[0_10px_40px_-20px_rgba(89,42,12,0.25)]"
    : "bg-transparent";

  const linkBase =
    "relative text-sm font-medium tracking-wide transition-colors duration-200";
  const linkColor = scrolled ? "text-ink-900" : "text-white";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${shellClasses}`}
    >
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6 md:px-10">
        {/* Brand */}
        <Link to="/" className="flex min-w-0 items-center gap-2">
          {brand.logoUrl ? (
            <img src={brand.logoUrl} alt={brand.name} className="h-8 w-auto sm:h-9" />
          ) : (
            <span
              className={`font-heading text-xl font-bold tracking-wider transition-colors sm:text-2xl ${
                scrolled ? "text-saffron-600" : "text-white"
              }`}
            >
              {brand.name}
            </span>
          )}
          <span
            aria-hidden
            className="hidden h-6 w-px bg-current opacity-30 md:block"
          />
          <span
            className={`hidden text-[10px] uppercase tracking-[0.28em] transition-colors md:block ${
              scrolled ? "text-ink-500" : "text-white/80"
            }`}
          >
            Where Memories Begin
          </span>
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-9 lg:flex">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `${linkBase} ${linkColor} hover:text-saffron-400 ${
                    isActive ? "text-saffron-400" : ""
                  }`
                }
              >
                {item.name}
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {user && <NotificationBell light={scrolled} />}
          {user ? (
            <Link
              to={dashboardPath}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                scrolled
                  ? "bg-cream-100 text-ink-900 hover:bg-cream-200"
                  : "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20"
              }`}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-saffron-400 to-saffron-600 text-xs font-bold text-white">
                {user.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
              </span>
              {user.role === "admin" || user.role === "manager" ? "Admin" : user.role === "guide" ? "Guide" : "Dashboard"}
            </Link>
          ) : (
            <Link
              to={authAction.path}
              className={`${linkBase} ${linkColor} hover:text-saffron-400`}
            >
              {authAction.name}
            </Link>
          )}
          <Link
            to={primaryAction.path}
            className="rounded-full bg-saffron-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 hover:shadow-[0_16px_40px_-12px_rgba(231,120,23,0.7)]"
          >
            {primaryAction.name}
          </Link>
        </div>

        {/* Mobile trigger */}
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
            scrolled
              ? "border-ink-500/20 text-ink-900 hover:bg-cream-100"
              : "border-white/30 text-white hover:bg-white/10"
          }`}
        >
          {open ? <HiX className="h-6 w-6" /> : <HiMenu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile menu panel */}
      <div
        className={`lg:hidden overflow-hidden bg-white/95 backdrop-blur-md transition-[max-height,opacity] duration-300 ease-out ${
          open ? "max-h-[100vh] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <ul className="flex flex-col px-6 py-4">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `block border-b border-cream-200 py-4 text-base font-medium text-ink-900 transition-colors hover:text-saffron-500 ${
                    isActive ? "text-saffron-500" : ""
                  }`
                }
              >
                {item.name}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-3 px-6 pb-8 pt-4">
          <Link
            to={user ? dashboardPath : authAction.path}
            className="w-full rounded-full border border-ink-500/20 py-3 text-center text-sm font-semibold text-ink-900 hover:bg-cream-100"
          >
            {user ? "My Dashboard" : authAction.name}
          </Link>
          <Link
            to={primaryAction.path}
            className="w-full rounded-full bg-saffron-500 py-3 text-center text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(231,120,23,0.5)]"
          >
            {primaryAction.name}
          </Link>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
