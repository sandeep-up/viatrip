import mongoose from "mongoose";

const newsletterSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: "website" },
    unsubscribedAt: { type: Date },
  },
  { timestamps: true }
);

const NewsletterSubscription = mongoose.model("NewsletterSubscription", newsletterSchema);
export default NewsletterSubscription;
