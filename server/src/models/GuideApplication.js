import mongoose from "mongoose";

/**
 * A user's application to become a verified tour guide.
 *
 * Flow: user submits (status=pending) → admin approves (user.role→guide) or
 * rejects. One application per user (unique). Approved application doubles as
 * the guide's public/professional profile.
 *
 * NOTE on Aadhaar: this is sensitive PII. It is only ever returned to admins,
 * and masked in list endpoints. In a production system you would encrypt this
 * at rest and integrate proper KYC — flagged in the app README.
 */
const guideApplicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },

    fullName: { type: String, required: true, trim: true },
    dob: { type: Date },
    gender: { type: String, enum: ["male", "female", "other", ""], default: "" },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    address: { type: String, default: "" },

    // KYC
    aadhaarNumber: { type: String, required: true, trim: true }, // 12 digits
    aadhaarFrontUrl: { type: String, default: "" },
    aadhaarBackUrl: { type: String, default: "" },
    selfieUrl: { type: String, default: "" },   // selfie holding Aadhaar
    photoUrl: { type: String, default: "" },     // profile photo
    // Back-compat: earlier single-image field.
    aadhaarImageUrl: { type: String, default: "" },

    // Professional
    city: { type: String, required: true, trim: true },
    areasCovered: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0, min: 0 },
    languages: { type: [String], default: [] },
    bio: { type: String, default: "", maxlength: 1000 },
    vehicleDetails: { type: String, default: "" },

    // Optional certificates (Cloudinary URLs)
    govtGuideCertUrl: { type: String, default: "" },
    tourismCertUrl: { type: String, default: "" },
    otherCertUrls: { type: [String], default: [] },

    emergencyContact: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
      relation: { type: String, default: "" },
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended", "more_info"],
      default: "pending",
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, default: "" },
    adminNotes: { type: String, default: "" },
    infoRequested: { type: String, default: "" }, // what extra docs admin asked for
  },
  { timestamps: true }
);

/** Mask Aadhaar to the last 4 digits for list views. */
guideApplicationSchema.methods.masked = function masked() {
  const obj = this.toObject();
  if (obj.aadhaarNumber) {
    obj.aadhaarNumber = "XXXX-XXXX-" + obj.aadhaarNumber.slice(-4);
  }
  return obj;
};

const GuideApplication = mongoose.model("GuideApplication", guideApplicationSchema);
export default GuideApplication;
