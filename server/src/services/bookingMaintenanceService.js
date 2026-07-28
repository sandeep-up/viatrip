import Booking from "../models/Booking.js";
import Slot from "../models/Slot.js";
import { releaseBookingRooms } from "./roomAvailabilityService.js";

/**
 * Capacity is reserved the moment a checkout starts, so a traveller who closes
 * the Razorpay window would otherwise hold those seats — or hotel rooms —
 * forever, and the departure or property would look fuller than it is.
 *
 * This sweeper expires `pending_payment` bookings older than `minutes` and
 * returns their capacity to inventory. It only touches bookings that never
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
    // Either kind of held capacity qualifies.
    $or: [{ seatsReserved: true }, { "stay.roomsReserved": true }],
    createdAt: { $lt: cutoff },
  }).select("_id kind slot seats hotel stay");

  let expired = 0;
  for (const booking of stale) {
    // Flip the flag first and only decrement if THIS update won the race, so a
    // concurrent cancel/verify can't double-release the same capacity.
    const claimed = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        status: "pending_payment",
        $or: [{ seatsReserved: true }, { "stay.roomsReserved": true }],
      },
      { $set: { seatsReserved: false, "stay.roomsReserved": false, status: "cancelled" } }
    );
    if (!claimed) continue;

    if (booking.kind === "hotel") {
      // The claim above already cleared the flag, so pass a copy that still
      // reads as reserved — otherwise the guarded release would no-op.
      const stay = booking.stay?.toObject ? booking.stay.toObject() : { ...booking.stay };
      await releaseBookingRooms({
        kind: "hotel",
        hotel: booking.hotel,
        stay: { ...stay, roomsReserved: true },
      });
    } else if (booking.slot && booking.seats > 0) {
      await Slot.updateOne({ _id: booking.slot }, { $inc: { seatsBooked: -booking.seats } });
    }
    expired += 1;
  }

  if (expired) console.log(`[capacity-sweeper] released ${expired} abandoned booking(s)`);
  return expired;
}
