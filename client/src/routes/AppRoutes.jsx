import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "./ProtectedRoute";

// Home ships in the initial bundle — every other page is loaded on demand
// via React.lazy so the first paint stays fast.
import Home from "../pages/Home/Home";

const Destinations        = lazy(() => import("../pages/Destinations/Destinations"));
const DestinationDetail   = lazy(() => import("../pages/Destinations/DestinationDetail"));
const Packages            = lazy(() => import("../pages/Packages/Packages"));
const PackageDetail       = lazy(() => import("../pages/Packages/PackageDetail"));
const Gallery             = lazy(() => import("../pages/Gallery/Gallery"));
const About               = lazy(() => import("../pages/About/About"));
const Contact             = lazy(() => import("../pages/Contact/Contact"));
const Login               = lazy(() => import("../pages/Login/Login"));
const Register            = lazy(() => import("../pages/Register/Register"));
const Dashboard           = lazy(() => import("../pages/Dashboard/Dashboard"));
const Booking             = lazy(() => import("../pages/Booking/Booking"));
const BookingConfirmation = lazy(() => import("../pages/Booking/BookingConfirmation"));
const Voucher             = lazy(() => import("../pages/Booking/Voucher"));
const NotFound            = lazy(() => import("../pages/NotFound/NotFound"));

// Admin is its own chunk tree — visitors to the public site never download
// admin JS at all.
const AdminLayout         = lazy(() => import("../layouts/AdminLayout"));
const AdminOverview       = lazy(() => import("../pages/Admin/AdminOverview"));
const AdminBookings       = lazy(() => import("../pages/Admin/AdminBookings"));
const AdminUsers          = lazy(() => import("../pages/Admin/AdminUsers"));
const AdminPackages       = lazy(() => import("../pages/Admin/AdminPackages"));
const AdminDestinations   = lazy(() => import("../pages/Admin/AdminDestinations"));
const AdminInbox          = lazy(() => import("../pages/Admin/AdminInbox"));
const AdminReviews        = lazy(() => import("../pages/Admin/AdminReviews"));
const AdminGallery        = lazy(() => import("../pages/Admin/AdminGallery"));
const AdminFaqs           = lazy(() => import("../pages/Admin/AdminFaqs"));
const AdminSiteContent    = lazy(() => import("../pages/Admin/AdminSiteContent"));
const AdminGuides         = lazy(() => import("../pages/Admin/AdminGuides"));
const AdminPickupPoints   = lazy(() => import("../pages/Admin/AdminPickupPoints"));
const AdminSlots          = lazy(() => import("../pages/Admin/AdminSlots"));
const AdminCoupons        = lazy(() => import("../pages/Admin/AdminCoupons"));
const AdminRefunds        = lazy(() => import("../pages/Admin/AdminRefunds"));
const AdminHotels         = lazy(() => import("../pages/Admin/AdminHotels"));
const Hotels              = lazy(() => import("../pages/Hotels/Hotels"));
const HotelDetail         = lazy(() => import("../pages/Hotels/HotelDetail"));

const GuideDashboard      = lazy(() => import("../pages/Guide/GuideDashboard"));
const BecomeGuide         = lazy(() => import("../pages/Guide/BecomeGuide"));
const PolicyPage          = lazy(() => import("../pages/Policy/PolicyPage"));
const VerifyAccount       = lazy(() => import("../pages/Verify/VerifyAccount"));
const ForgotPassword      = lazy(() => import("../pages/Login/ForgotPassword"));

/**
 * Fallback for lazy-loaded chunks — kept minimal to avoid layout shift.
 * Rendered inside <Suspense> around each lazy page.
 */
function ChunkFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center pt-24 text-ink-500">
      Loading…
    </div>
  );
}

const lazyRoute = (Element) => (
  <Suspense fallback={<ChunkFallback />}>
    <Element />
  </Suspense>
);

const router = createBrowserRouter([
  // -------------------- Public site --------------------
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },

      { path: "destinations",       element: lazyRoute(Destinations) },
      { path: "destinations/:slug", element: lazyRoute(DestinationDetail) },

      { path: "packages",           element: lazyRoute(Packages) },
      { path: "packages/:slug",     element: lazyRoute(PackageDetail) },
      { path: "hotels",             element: lazyRoute(Hotels) },
      { path: "hotels/:slug",       element: lazyRoute(HotelDetail) },

      { path: "gallery", element: lazyRoute(Gallery) },
      { path: "about",   element: lazyRoute(About) },
      { path: "contact", element: lazyRoute(Contact) },

      // Help Center + policies (content editable via Admin → Site Content)
      { path: "help",              element: <Suspense fallback={<ChunkFallback />}><PolicyPage policyKey="helpCenter" eyebrow="Support" title="Help Center" description="Answers and support for your ViaTrip journey." /></Suspense> },
      { path: "policies/booking",  element: <Suspense fallback={<ChunkFallback />}><PolicyPage policyKey="booking" eyebrow="Policies" title="Booking Policy" description="How bookings and payments work at ViaTrip." /></Suspense> },
      { path: "policies/refunds",  element: <Suspense fallback={<ChunkFallback />}><PolicyPage policyKey="refunds" eyebrow="Policies" title="Cancellation & Refunds" description="Our cancellation timeline and refund process." /></Suspense> },
      { path: "policies/terms",    element: <Suspense fallback={<ChunkFallback />}><PolicyPage policyKey="terms" eyebrow="Legal" title="Terms & Conditions" description="The terms governing use of ViaTrip." /></Suspense> },
      { path: "policies/privacy",  element: <Suspense fallback={<ChunkFallback />}><PolicyPage policyKey="privacy" eyebrow="Legal" title="Privacy Policy" description="How ViaTrip handles your data." /></Suspense> },

      { path: "login",    element: lazyRoute(Login) },
      { path: "register", element: lazyRoute(Register) },
      { path: "forgot-password", element: lazyRoute(ForgotPassword) },

      { path: "dashboard", element: <ProtectedRoute>{lazyRoute(Dashboard)}</ProtectedRoute> },
      { path: "verify",    element: <ProtectedRoute>{lazyRoute(VerifyAccount)}</ProtectedRoute> },
      { path: "become-a-guide", element: <ProtectedRoute>{lazyRoute(BecomeGuide)}</ProtectedRoute> },

      { path: "book/:slug",                element: <ProtectedRoute>{lazyRoute(Booking)}</ProtectedRoute> },
      { path: "booking/:id/confirmation",  element: <ProtectedRoute>{lazyRoute(BookingConfirmation)}</ProtectedRoute> },

      { path: "*", element: lazyRoute(NotFound) },
    ],
  },

  // -------------------- Printable voucher --------------------
  // Deliberately outside MainLayout: the navbar/footer must not appear on a
  // printed voucher, and the page renders its own standalone chrome.
  {
    path: "/booking/:id/voucher",
    element: <ProtectedRoute>{lazyRoute(Voucher)}</ProtectedRoute>,
  },

  // -------------------- Admin panel --------------------
  {
    path: "/admin",
    element: (
      <ProtectedRoute role={["admin", "manager"]}>
        <Suspense fallback={<ChunkFallback />}>
          <AdminLayout />
        </Suspense>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: lazyRoute(AdminOverview) },

      // Website Manager (content) — admins are blocked from these.
      { path: "packages",     element: <ProtectedRoute role="manager">{lazyRoute(AdminPackages)}</ProtectedRoute> },
      { path: "hotels",       element: <ProtectedRoute role="manager">{lazyRoute(AdminHotels)}</ProtectedRoute> },
      { path: "destinations", element: <ProtectedRoute role="manager">{lazyRoute(AdminDestinations)}</ProtectedRoute> },
      { path: "gallery",      element: <ProtectedRoute role="manager">{lazyRoute(AdminGallery)}</ProtectedRoute> },
      { path: "faqs",         element: <ProtectedRoute role="manager">{lazyRoute(AdminFaqs)}</ProtectedRoute> },
      { path: "reviews",      element: <ProtectedRoute role="manager">{lazyRoute(AdminReviews)}</ProtectedRoute> },
      { path: "site-content", element: <ProtectedRoute role="manager">{lazyRoute(AdminSiteContent)}</ProtectedRoute> },
      { path: "pickup-points",element: <ProtectedRoute role="manager">{lazyRoute(AdminPickupPoints)}</ProtectedRoute> },
      { path: "departures",   element: <ProtectedRoute role="manager">{lazyRoute(AdminSlots)}</ProtectedRoute> },
      { path: "coupons",      element: <ProtectedRoute role="manager">{lazyRoute(AdminCoupons)}</ProtectedRoute> },

      // Admin (business) — managers are blocked from these.
      { path: "bookings",     element: <ProtectedRoute role="admin">{lazyRoute(AdminBookings)}</ProtectedRoute> },
      { path: "refunds",      element: <ProtectedRoute role="admin">{lazyRoute(AdminRefunds)}</ProtectedRoute> },
      { path: "guides",       element: <ProtectedRoute role="admin">{lazyRoute(AdminGuides)}</ProtectedRoute> },
      { path: "users",        element: <ProtectedRoute role="admin">{lazyRoute(AdminUsers)}</ProtectedRoute> },
      { path: "inbox",        element: <ProtectedRoute role="admin">{lazyRoute(AdminInbox)}</ProtectedRoute> },
    ],
  },

  // -------------------- Guide dashboard --------------------
  {
    path: "/guide",
    element: (
      <ProtectedRoute role="guide">
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: lazyRoute(GuideDashboard) },
    ],
  },
]);

function AppRoutes() {
  return <RouterProvider router={router} />;
}

export default AppRoutes;
