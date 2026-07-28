import Booking from "../models/Booking.js";
import Slot from "../models/Slot.js";
import { releaseBookingRooms } from "./roomAvailabilityService.js";
import { notifyReviewRequest } from "./notificationService.js";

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

/**
 * Mark confirmed bookings `completed` once the journey is over, and invite the
 * traveller to review it.
 *
 * This is what makes reviews reachable at all: a review may only be written
 * against a COMPLETED booking, and nothing else in the system ever sets that
 * status — without this sweeper, every booking would sit at `confirmed`
 * forever and no customer could review anything.
 *
 * "Over" means the travel date (or hotel check-out) is more than `graceHours`
 * in the past. The grace period avoids congratulating someone on a trip they
 * are still on, and absorbs timezone drift on date-only values.
 *
 * @param {number} graceHours — how long after the end date to wait.
 * @returns {Promise<number>} how many bookings were completed.
 */
export async function completeFinishedBookings(graceHours = 12) {
  const cutoff = new Date(Date.now() - graceHours * 3_600_000);

  const finished = await Booking.find({
    status: "confirmed",
    "payment.status": "paid",
    // A stay ends at check-out; a tour ends on its travel date.
    $or: [
      { kind: "hotel", "stay.checkOut": { $lt: cutoff } },
      { kind: { $ne: "hotel" }, travelDate: { $lt: cutoff } },
    ],
  })
    .populate("package", "title slug")
    .populate("hotel", "name slug");

  let completed = 0;
  for (const booking of finished) {
    // Conditional claim: only the update that actually flips `confirmed` sends
    // the review request, so a concurrent run can't email the customer twice.
    const claimed = await Booking.findOneAndUpdate(
      { _id: booking._id, status: "confirmed" },
      { $set: { status: "completed" } }
    );
    if (!claimed) continue;

    completed += 1;
    // notify() swallows its own failures — a dead mailbox must not stop the
    // rest of the batch from being marked complete.
    await notifyReviewRequest(booking);
  }

  if (completed) console.log(`[completion-sweeper] completed ${completed} booking(s)`);
  return completed;
}
