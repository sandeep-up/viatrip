import asyncHandler from "../utils/asyncHandler.js";
import { ok } from "../utils/ApiResponse.js";

import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import Destination from "../models/Destination.js";
import ContactMessage from "../models/ContactMessage.js";
import NewsletterSubscription from "../models/NewsletterSubscription.js";
import GuideApplication from "../models/GuideApplication.js";

/**
 * Aggregated dashboard stats for the admin home screen.
 * Runs every query in parallel — the whole payload is a single round-trip.
 */
export const getDashboardStats = asyncHandler(async (_req, res) => {
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    userCount, adminCount, guideCount, managerCount, pendingGuideApps,
    bookingsTotal, bookingsConfirmed, bookingsPending,
    revenueAgg,
    revenueLast30dAgg,
    packagesActive, destinationsActive,
    contactsOpen, newsletterCount,
    recentBookings,
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ role: "guide" }),
    User.countDocuments({ role: "manager" }),
    GuideApplication.countDocuments({ status: "pending" }),

    Booking.countDocuments({}),
    Booking.countDocuments({ status: "confirmed" }),
    Booking.countDocuments({ status: "pending_payment" }),

    Booking.aggregate([
      { $match: { status: "confirmed" } },
      { $group: { _id: null, total: { $sum: "$priceSnapshot.total" } } },
    ]),
    Booking.aggregate([
      { $match: { status: "confirmed", "payment.paidAt": { $gte: since30d } } },
      { $group: { _id: null, total: { $sum: "$priceSnapshot.total" } } },
    ]),

    Package.countDocuments({ isActive: true }),
    Destination.countDocuments({ isActive: true }),

    ContactMessage.countDocuments({ handled: false }),
    NewsletterSubscription.countDocuments({ unsubscribedAt: null }),

    Booking.find({})
      .populate("user", "name email")
      .populate("package", "title slug")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  res.json(ok({
    users: { total: userCount, admins: adminCount, guides: guideCount, managers: managerCount },
    guideApplications: { pending: pendingGuideApps },
    bookings: { total: bookingsTotal, confirmed: bookingsConfirmed, pending: bookingsPending },
    revenue: {
      lifetime: revenueAgg[0]?.total ?? 0,
      last30d: revenueLast30dAgg[0]?.total ?? 0,
    },
    catalog: { packages: packagesActive, destinations: destinationsActive },
    inbox: { contacts: contactsOpen, newsletter: newsletterCount },
    recentBookings,
  }));
});

export const listContactMessages = asyncHandler(async (_req, res) => {
  const items = await ContactMessage.find({}).sort({ createdAt: -1 }).limit(200).lean();
  res.json(ok(items));
});

export const markContactHandled = asyncHandler(async (req, res) => {
  const doc = await ContactMessage.findByIdAndUpdate(
    req.params.id,
    { handled: true },
    { new: true }
  );
  res.json(ok(doc));
});
