import mongoose from "mongoose";

/**
 * Per-night room availability: one row per (hotel, roomCode, date).
 *
 * Hotel stays span a date RANGE, so availability can't be a single counter the
 * way slot seats are — a room free on the 3rd may be sold out on the 4th. Each
 * night is tracked independently and a booking must win every night in its
 * range or none of them.
 *
 * Rows are created lazily on first booking; a missing row simply means zero
 * booked. `date` is normalized to UTC midnight so a night is one exact key
 * regardless of the caller's timezone.
 */
const roomInventorySchema = new mongoose.Schema(
  {
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", required: true },
    roomCode: { type: String, required: true },
    date: { type: Date, required: true },

    booked: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true }
);

// The uniqueness that makes the atomic reserve/release safe.
roomInventorySchema.index({ hotel: 1, roomCode: 1, date: 1 }, { unique: true });

const RoomInventory = mongoose.model("RoomInventory", roomInventorySchema);
export default RoomInventory;
