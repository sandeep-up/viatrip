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

/** Site-wide default cancellation slab (mirrors Package.cancellationRules). */
const cancellationRuleSchema = new mongoose.Schema(
  {
    daysBefore: { type: Number, required: true, min: 0 },
    deductionType: { type: String, enum: ["percent", "fixed"], default: "percent" },
    deductionValue: { type: Number, required: true, min: 0 },
    label: { type: String, default: "" },
  },
  { _id: false }
);

/**
 * A repeatable content card: the "Why ViaTrip" pillars, the "How it works"
 * steps, and the About values all share this shape.
 *
 * `icon` is a STRING KEY (e.g. "temple", "compass"), not markup — the component
 * maps it to a react-icons component. That keeps this document
 * JSON-serializable and, more importantly, stops a content editor from being
 * able to inject markup into the page.
 */
const contentCardSchema = new mongoose.Schema(
  {
    icon: { type: String, default: "" },
    number: { type: String, default: "" }, // "01", "02" — for numbered steps
    title: { type: String, required: true },
    body: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
  },
  { _id: false }
);

/** A section wrapper: heading block plus its cards. */
function sectionWithCards(cardsKey) {
  return new mongoose.Schema(
    {
      eyebrow: { type: String, default: "" },
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      [cardsKey]: { type: [contentCardSchema], default: [] },
    },
    { _id: false }
  );
}

/** An About-page team member. Shape matches what the page already renders. */
const teamMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    role: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
  },
  { _id: false }
);

/** One primary-navigation entry. */
const navItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    path: { type: String, required: true },
  },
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

    /**
     * Primary navigation. Empty ⇒ the client falls back to its built-in menu,
     * so a manager who clears this by accident doesn't strand the whole site
     * without navigation.
     */
    navigation: { type: [navItemSchema], default: [] },

    // --- Marketing sections, fully manager-editable ---
    whyChooseUs: { type: sectionWithCards("pillars"), default: () => ({}) },
    process:     { type: sectionWithCards("steps"),   default: () => ({}) },

    /** The About page. `story` and `numbers` are free-form blocks. */
    about: {
      eyebrow: { type: String, default: "" },
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      story: { type: [String], default: [] },       // paragraphs
      numbers: { type: [statSchema], default: [] }, // { value, label }
      values: { type: [contentCardSchema], default: [] },
      team: { type: [teamMemberSchema], default: [] },
    },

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

      /**
       * Default refund slabs, used for packages that don't define their own.
       * Mirrors the published refund policy: free ≥15 days out, 50% kept
       * between 7–14 days, nothing refunded inside 7 days.
       */
      cancellationRules: {
        type: [cancellationRuleSchema],
        default: () => [
          { daysBefore: 15, deductionType: "percent", deductionValue: 0,   label: "15+ days before departure — full refund" },
          { daysBefore: 7,  deductionType: "percent", deductionValue: 50,  label: "7–14 days before departure — 50% refund" },
          { daysBefore: 0,  deductionType: "percent", deductionValue: 100, label: "Less than 7 days before departure — non-refundable" },
        ],
      },

      /**
       * When true, a customer cancellation is sent straight to Razorpay without
       * waiting for an admin to approve it (targets the "refund within 24h"
       * commitment). Turn off to review every refund manually.
       */
      autoApproveRefunds: { type: Boolean, default: true },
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
