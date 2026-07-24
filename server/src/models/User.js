import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/**
 * User document.
 *
 * Auth strategies supported: email+password, email/phone OTP, and (later)
 * Google OAuth via `googleId`. A single user document can hold any subset.
 */
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },

    email: {
      type: String, trim: true, lowercase: true, index: true, sparse: true,
      unique: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email"],
    },
    emailVerified: { type: Boolean, default: false },

    phone: { type: String, trim: true, index: true, sparse: true, unique: true },
    phoneVerified: { type: Boolean, default: false },

    // Nullable — users signed in via OTP/Google may not have one.
    passwordHash: { type: String, select: false },

    googleId: { type: String, index: true, sparse: true, unique: true },

    avatarUrl: { type: String },

    // Roles:
    //  user    — customer (books, reviews)
    //  guide   — approved tour guide (sees assigned bookings)
    //  manager — website manager (content management, no user/role admin)
    //  admin   — full control incl. role management + guide approval
    role: { type: String, enum: ["user", "guide", "manager", "admin"], default: "user", index: true },
    status: { type: String, enum: ["active", "suspended"], default: "active" },

    // Guide-only: whether they're currently accepting trip assignments.
    isAvailable: { type: Boolean, default: true },

    // Refresh tokens are tracked so a logout / password-change can invalidate
    // sessions across devices without maintaining a full session store.
    refreshTokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.index({ email: 1, phone: 1 });

userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, 12);
};

userSchema.methods.verifyPassword = async function verifyPassword(plain) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  const { _id, name, email, phone, role, avatarUrl, emailVerified, phoneVerified, isAvailable, createdAt } = this;
  return { id: _id, name, email, phone, role, avatarUrl, emailVerified, phoneVerified, isAvailable, createdAt };
};

const User = mongoose.model("User", userSchema);
export default User;
