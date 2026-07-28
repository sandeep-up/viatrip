/**
 * Room availability — the overbooking guard for hotel stays.
 *
 * A stay spans a date range, so a booking must win EVERY night in that range.
 * Each night is claimed with a conditional `$inc` (the same technique the slot
 * seat guard uses); if any night is full, the nights already claimed are handed
 * back before the caller ever sees an error. There is no window in which a
 * partial reservation is visible as confirmed.
 *
 * A note on the check-out night: a stay from the 3rd to the 5th occupies the
 * nights of the 3rd and 4th — the room is free again on the 5th. So ranges are
 * always half-open, [checkIn, checkOut).
 */
import RoomInventory from "../models/RoomInventory.js";
import ApiError from "../utils/ApiError.js";

/** Normalize to UTC midnight so one calendar night is exactly one key. */
export function normalizeDate(d) {
  const date = new Date(d);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Every night occupied by a stay: [checkIn, checkOut). */
export function nightsBetween(checkIn, checkOut) {
  const start = normalizeDate(checkIn);
  const end = normalizeDate(checkOut);
  const out = [];
  for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(new Date(d));
  }
  return out;
}

/** Whole nights in a stay. */
export function nightCount(checkIn, checkOut) {
  return nightsBetween(checkIn, checkOut).length;
}

/**
 * How many of `roomCode` remain free on every night of the range.
 * Read-only — a positive result is a hint, not a hold; the reservation itself
 * re-checks atomically.
 *
 * @returns {Promise<number>} the smallest availability across the range
 */
export async function availableRooms({ hotelId, roomCode, totalRooms, checkIn, checkOut }) {
  const nights = nightsBetween(checkIn, checkOut);
  if (nights.length === 0) return 0;

  const rows = await RoomInventory.find({
    hotel: hotelId,
    roomCode,
    date: { $gte: nights[0], $lte: nights[nights.length - 1] },
  })
    .select("date booked")
    .lean();

  const bookedByDate = new Map(rows.map((r) => [normalizeDate(r.date).getTime(), r.booked]));

  // The binding constraint is the fullest night in the range.
  let min = totalRooms;
  for (const night of nights) {
    const booked = bookedByDate.get(night.getTime()) || 0;
    min = Math.min(min, totalRooms - booked);
  }
  return Math.max(0, min);
}

/**
 * Claim `rooms` of `roomCode` for every night of the stay, or nothing.
 *
 * @throws {ApiError} 409 when any night lacks capacity
 */
export async function reserveRooms({ hotelId, roomCode, totalRooms, checkIn, checkOut, rooms }) {
  const nights = nightsBetween(checkIn, checkOut);
  if (nights.length === 0) throw ApiError.badRequest("Check-out must be after check-in.");
  if (rooms < 1) throw ApiError.badRequest("At least one room is required.");

  const claimed = [];
  for (const night of nights) {
    // Ensure the row exists so the guarded increment below has something to
    // match. Separate from the claim itself: an upsert whose filter encodes the
    // capacity guard would raise a duplicate-key error instead of a clean miss.
    await RoomInventory.updateOne(
      { hotel: hotelId, roomCode, date: night },
      { $setOnInsert: { booked: 0 } },
      { upsert: true }
    );

    // The atomic claim: only succeeds while capacity remains.
    const won = await RoomInventory.findOneAndUpdate(
      { hotel: hotelId, roomCode, date: night, booked: { $lte: totalRooms - rooms } },
      { $inc: { booked: rooms } },
      { new: true }
    );

    if (!won) {
      await releaseNights(hotelId, roomCode, claimed, rooms); // hand back the rest
      const label = night.toISOString().slice(0, 10);
      throw ApiError.conflict(
        `Only ${await availableRooms({ hotelId, roomCode, totalRooms, checkIn, checkOut })} room(s) left — ${label} is fully booked.`
      );
    }
    claimed.push(night);
  }
}

/** Give back `rooms` on each of `nights`. Never throws — used on rollback. */
async function releaseNights(hotelId, roomCode, nights, rooms) {
  if (!nights.length) return;
  try {
    await RoomInventory.updateMany(
      { hotel: hotelId, roomCode, date: { $in: nights } },
      { $inc: { booked: -rooms } }
    );
  } catch (err) {
    console.error("[rooms] rollback failed:", err.message);
  }
}

/**
 * Release the rooms held by a booking (cancellation, refund, expiry).
 *
 * Guarded by `stay.roomsReserved` so calling it twice — cancel then refund,
 * say — cannot drive the counters below zero and invent phantom capacity.
 * Mutates the booking; the caller is responsible for saving it.
 */
export async function releaseBookingRooms(booking) {
  if (booking.kind !== "hotel") return;
  const { roomCode, checkIn, checkOut, rooms, roomsReserved } = booking.stay || {};
  if (!roomsReserved || !roomCode || !checkIn || !checkOut || !rooms) return;

  await releaseNights(booking.hotel, roomCode, nightsBetween(checkIn, checkOut), rooms);
  booking.stay.roomsReserved = false;
}
