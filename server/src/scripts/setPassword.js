/**
 * Change a user's password by email — for admin/manager/guide/customer.
 *
 * The password is hashed properly (bcrypt) via the User model, and every other
 * session is invalidated by bumping refreshTokenVersion, so old logins are
 * signed out. Also un-suspends the account if it was suspended.
 *
 * Usage (from the `server/` folder, with MONGO_URI set in .env):
 *
 *   npm run set-password -- admin@viatrip.in "MyNewStrongPass123"
 *   npm run set-password -- manager@viatrip.in "AnotherStrongPass"
 *
 * The `--` is required so npm passes the arguments through to the script.
 */
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";

async function run() {
  const email = (process.argv[2] || "").trim().toLowerCase();
  const newPassword = process.argv[3];

  if (!email || !newPassword) {
    console.error('Usage: npm run set-password -- <email> "<newPassword>"');
    process.exit(1);
  }
  if (newPassword.length < 8) {
    console.error("[set-password] Password must be at least 8 characters.");
    process.exit(1);
  }

  await connectDB();

  const user = await User.findOne({ email });
  if (!user) {
    console.error(`[set-password] No user found with email: ${email}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  await user.setPassword(newPassword);
  user.status = "active";
  user.refreshTokenVersion = (user.refreshTokenVersion || 0) + 1; // sign out old sessions
  await user.save();

  console.log(`[set-password] ✅ Password updated for ${email} (role: ${user.role}).`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("[set-password] failed:", err.message);
  process.exit(1);
});
