import mongoose from "mongoose";

/**
 * SiteContent — a SINGLETON document holding all editable, site-wide content
 * that used to live in the client's data/config files:
 *   hero, statistics, company info, footer, contact.
 *
 * There is only ever ONE of these. Use `SiteContent.getSingleton()` to read
 * (it lazily creates a default doc on first access) and a plain findOneAndUpdate
 * to write. Fetched once by the client at boot into SiteContext.
 */

const ctaSchema = new mongoose.Schema(
  { label: { type: String, default: "" }, href: { type: String, default: "" } },
  { _id: false }
);

const statSchema = new mongoose.Schema(
  { value: { type: String, required: true }, label: { type: String, required: true } },
  { _id: false }
);

const searchOptionSchema = new mongoose.Schema(
  { value: { type: String, required: true }, label: { type: String, required: true } },
  { _id: false }
);

const footerLinkSchema = new mongoose.Schema(
  { label: { type: String, required: true }, to: { type: String, required: true } },
  { _id: false }
);

const footerColumnSchema = new mongoose.Schema(
  { title: { type: String, required: true }, links: { type: [footerLinkSchema], default: [] } },
  { _id: false }
);

const siteContentSchema = new mongoose.Schema(
  {
    // Guarantees a single row: every write targets { key: "singleton" }.
    key: { type: String, default: "singleton", unique: true, index: true },

    // --- Brand ---
    brand: {
      name: { type: String, default: "ViaTrip" },
      tagline: { type: String, default: "Sacred Journeys, Curated with Devotion" },
      description: {
        type: String,
        default: "Premium pilgrimage tours across India's most sacred destinations.",
      },
      logoUrl: { type: String, default: "" },      // Cloudinary URL
      faviconUrl: { type: String, default: "" },   // Cloudinary URL
    },

    // --- Hero ---
    hero: {
      backgroundUrl: { type: String, default: "" }, // Cloudinary URL
      eyebrow: { type: String, default: "Experience the Divine" },
      headlineLead: { type: String, default: "Begin Your" },
      headlineAccent: { type: String, default: "Sacred Journey" },
      subtitle: {
        type: String,
        default:
          "Explore the timeless beauty of India's holiest cities with carefully curated pilgrimage experiences.",
      },
      primaryCta: { type: ctaSchema, default: () => ({ label: "Explore Packages", href: "/packages" }) },
      secondaryCta: { type: ctaSchema, default: () => ({ label: "Talk to an Expert", href: "/contact" }) },
      searchDestinations: { type: [searchOptionSchema], default: [] },
      searchDurations: { type: [searchOptionSchema], default: [] },
    },

    // --- Statistics band ---
    stats: { type: [statSchema], default: [] },

    // --- Contact / company info ---
    contact: {
      phone: { type: String, default: "" },
      phoneHref: { type: String, default: "" },
      email: { type: String, default: "" },
      emailHref: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      whatsappHref: { type: String, default: "" },
      address: {
        line1: { type: String, default: "" },
        line2: { type: String, default: "" },
        city: { type: String, default: "" },
        state: { type: String, default: "" },
        pincode: { type: String, default: "" },
        country: { type: String, default: "India" },
      },
      hours: { type: String, default: "" },
      mapEmbedUrl: { type: String, default: "" },
    },

    // --- Social links ---
    socials: {
      instagram: { type: String, default: "" },
      facebook: { type: String, default: "" },
      youtube: { type: String, default: "" },
      twitter: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
    },

    // --- Footer ---
    footer: {
      intro: { type: String, default: "" },
      columns: { type: [footerColumnSchema], default: [] },
      payments: { type: [String], default: [] },
    },

    // --- Legal ---
    legal: {
      entity: { type: String, default: "" },
      gstin: { type: String, default: "" },
    },

    // --- Booking rules (admin-configurable, not hardcoded) ---
    booking: {
      taxPercent: { type: Number, default: 5, min: 0, max: 100 },
      advancePercent: { type: Number, default: 25, min: 0, max: 100 },
      currency: { type: String, default: "INR" },
      // Verification gates. Email works with SMTP today. Turn phone ON once an
      // SMS gateway is configured, otherwise customers can't receive the code.
      requireEmailVerification: { type: Boolean, default: true },
      requirePhoneVerification: { type: Boolean, default: false },
    },

    // --- Policy pages (editable long-form text; rendered as paragraphs) ---
    policies: {
      helpCenter: { type: String, default: "" },
      booking: { type: String, default: "" },
      refunds: { type: String, default: "" },
      terms: { type: String, default: "" },
      privacy: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

/** Read (or lazily create) the one-and-only site content document. */
siteContentSchema.statics.getSingleton = async function getSingleton() {
  let doc = await this.findOne({ key: "singleton" });
  if (!doc) doc = await this.create({ key: "singleton" });
  return doc;
};

const SiteContent = mongoose.model("SiteContent", siteContentSchema);
export default SiteContent;
