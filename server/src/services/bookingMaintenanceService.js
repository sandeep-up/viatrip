import Booking from "../models/Booking.js";
import Slot from "../models/Slot.js";

/**
 * Seats are reserved the moment a checkout starts, so a traveller who closes
 * the Razorpay window would otherwise hold those seats forever and the
 * departure would look fuller than it is.
 *
 * This sweeper expires `pending_payment` bookings older than `minutes` and
 * returns their seats to the departure. It only touches bookings that never
 * reached `paid`, so a confirmed booking is never affected.
 *
 * @param {number} minutes — grace period before an unpaid booking expires.
 * @returns {Promise<number>} how many bookings were expired.
 */
export async function releaseAbandonedBookings(minutes = 30) {
  const cutoff = new Date(Date.now() - minutes * 60_000);

  const stale = await Booking.find({
    status: "pending_payment",
    "payment.status": { $ne: "paid" },
    seatsReserved: true,
    createdAt: { $lt: cutoff },
  }).select("_id slot seats");

  let expired = 0;
  for (const booking of stale) {
    // Flip the flag first and only decrement if THIS update won the race, so a
    // concurrent cancel/verify can't double-release the same seats.
    const claimed = await Booking.findOneAndUpdate(
      { _id: booking._id, seatsReserved: true, status: "pending_payment" },
      { $set: { seatsReserved: false, status: "cancelled" } }
    );
    if (!claimed) continue;

    if (booking.slot && booking.seats > 0) {
      await Slot.updateOne({ _id: booking.slot }, { $inc: { seatsBooked: -booking.seats } });
    }
    expired += 1;
  }

  if (expired) console.log(`[seat-sweeper] released ${expired} abandoned booking(s)`);
  return expired;
}
