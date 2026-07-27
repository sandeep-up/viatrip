import mongoose from "mongoose";

/**
 * Coupon — a promotional discount code applied at checkout.
 *
 * Discount is either a percentage (optionally capped by maxDiscount) or a fixed
 * rupee amount. Validity is bounded by a date window and usage counters. Coupons
 * are website content — managed by the Website Manager, not Admin.
 *
 * All validation and the actual discount math live on the schema (`evaluate`)
 * so the booking controller has a single, testable source of truth and the
 * public "apply coupon" endpoint and the create-booking path stay in sync.
 */
const couponSchema = new mongoose.Schema(
  {
    // Stored & compared uppercased so "diwali" and "DIWALI" are the same code.
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
      minlength: 3,
      maxlength: 24,
    },
    description: { type: String, default: "" },

    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { type: Number, required: true, min: 0 },

    // percent-only cap on the rupee discount (0/null ⇒ uncapped).
    maxDiscount: { type: Number, default: null, min: 0 },

    // Minimum order subtotal (₹) required to use the coupon.
    minAmount: { type: Number, default: 0, min: 0 },

    validFrom: { type: Date, default: null },
    validTo: { type: Date, default: null },

    // Total redemptions allowed across all users (0/null ⇒ unlimited).
    usageLimit: { type: Number, default: null, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    // Redemptions allowed per user (0/null ⇒ unlimited).
    perUserLimit: { type: Number, default: null, min: 0 },

    // Empty ⇒ applies to every package. Otherwise restricted to these.
    packages: [{ type: mongoose.Schema.Types.ObjectId, ref: "Package" }],

    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

/**
 * Evaluate this coupon against an order and return either a friendly error or
 * the computed discount.
 *
 * @param {Object} p
 * @param {number} p.subtotal   — order subtotal in ₹ (before tax)
 * @param {string} p.packageId  — the package being booked
 * @param {number} p.userUsage  — how many times THIS user has already used it
 * @returns {{ ok: boolean, message?: string, discount?: number }}
 */
couponSchema.methods.evaluate = function evaluate({ subtotal, packageId, userUsage = 0 }) {
  const now = Date.now();

  if (!this.isActive) return { ok: false, message: "This coupon is no longer active." };
  if (this.validFrom && now < this.validFrom.getTime())
    return { ok: false, message: "This coupon isn't active yet." };
  if (this.validTo && now > this.validTo.getTime())
    return { ok: false, message: "This coupon has expired." };
  if (this.usageLimit && this.usedCount >= this.usageLimit)
    return { ok: false, message: "This coupon has reached its usage limit." };
  if (this.perUserLimit && userUsage >= this.perUserLimit)
    return { ok: false, message: "You've already used this coupon." };
  if (this.minAmount && subtotal < this.minAmount)
    return { ok: false, message: `Add ₹${this.minAmount - subtotal} more to use this coupon.` };
  if (
    this.packages?.length &&
    !this.packages.some((id) => id.toString() === String(packageId))
  ) {
    return { ok: false, message: "This coupon doesn't apply to this package." };
  }

  let discount =
    this.type === "percent" ? Math.round((subtotal * this.value) / 100) : this.value;
  if (this.type === "percent" && this.maxDiscount)
    discount = Math.min(discount, this.maxDiscount);
  // Never discount more than the order itself.
  discount = Math.min(discount, subtotal);

  return { ok: true, discount };
};

const Coupon = mongoose.model("Coupon", couponSchema);
export default Coupon;
