/**
 * Seed the database with destinations + packages + an admin user.
 *
 * Content is inlined here (mirrors the client-side data files) so the
 * server has no cross-boundary import into the client bundle. Update this
 * file whenever new destinations or packages are added client-side.
 *
 * Usage:
 *   npm run seed
 */
import env from "../config/env.js";
import { connectDB } from "../config/db.js";
import mongoose from "mongoose";

import Destination from "../models/Destination.js";
import Package from "../models/Package.js";
import User from "../models/User.js";
import SiteContent from "../models/SiteContent.js";
import Faq from "../models/Faq.js";
import PickupPoint from "../models/PickupPoint.js";
import Slot from "../models/Slot.js";
import Coupon from "../models/Coupon.js";
import Hotel from "../models/Hotel.js";
import RoomInventory from "../models/RoomInventory.js";
import hotelsSeed from "./hotelSeed.js";

const PLACEHOLDER = "https://placehold.co/1200x800/E77817/FBF6EC?text=ViaTrip";

const destinationsSeed = [
  {
    slug: "varanasi",
    name: "Varanasi",
    state: "Uttar Pradesh",
    tagline: "The Eternal City on the Ganges",
    summary: "Kashi Vishwanath, Ganga Aarti and the sacred ghats.",
    heroImageUrl: PLACEHOLDER,
    highlights: ["Kashi Vishwanath", "Ganga Aarti", "Sarnath", "Sunrise boat ride"],
    intro: ["Older than history, older than tradition — Varanasi sits on a curve of the Ganga where sunrise turns the ghats gold."],
    placesToVisit: [
      { name: "Dashashwamedh Ghat", body: "Home of the evening Ganga Aarti." },
      { name: "Assi Ghat", body: "Calm ghat, perfect for sunrise." },
    ],
    temples: [
      { name: "Kashi Vishwanath Temple", note: "One of the twelve Jyotirlingas." },
      { name: "Sankat Mochan Hanuman Temple", note: "Founded by Tulsidas." },
    ],
    mapEmbedUrl: "https://www.google.com/maps?q=Varanasi,India&output=embed",
    bestTimeToVisit: "October to March",
    gettingThere: "Lal Bahadur Shastri Airport (VNS)",
    tips: ["Attend the sunrise boat ride.", "Wear modest clothing at temples."],
    startingFromPrice: 8999,
    typicalDuration: "3 Days · 2 Nights",
    rating: 4.9,
    reviewCount: 1284,
    displayOrder: 1,
  },
  {
    slug: "ayodhya",
    name: "Ayodhya",
    state: "Uttar Pradesh",
    tagline: "Birthplace of Lord Rama",
    summary: "Ram Mandir, Hanuman Garhi, Saryu Ghat.",
    heroImageUrl: PLACEHOLDER,
    highlights: ["Ram Mandir", "Hanuman Garhi", "Saryu Aarti", "Kanak Bhawan"],
    intro: ["Ayodhya, the eternal city of Lord Rama, is one of India's most sacred pilgrimage centres."],
    placesToVisit: [{ name: "Ram Ki Paidi", body: "Riverside steps for mass aartis." }],
    temples: [
      { name: "Shri Ram Janmabhoomi Mandir", note: "The grand temple at Lord Rama's birthplace." },
      { name: "Hanuman Garhi", note: "76 steps up to a hilltop shrine." },
    ],
    mapEmbedUrl: "https://www.google.com/maps?q=Ayodhya,India&output=embed",
    bestTimeToVisit: "October to March",
    gettingThere: "Maharshi Valmiki Airport (AYJ)",
    tips: ["Book VIP darshan in advance."],
    startingFromPrice: 9499,
    typicalDuration: "3 Days · 2 Nights",
    rating: 4.9,
    reviewCount: 962,
    displayOrder: 2,
  },
  {
    slug: "prayagraj",
    name: "Prayagraj",
    state: "Uttar Pradesh",
    tagline: "The Sangam of Three Sacred Rivers",
    summary: "Triveni Sangam, Akshayavat, Bade Hanuman Ji.",
    heroImageUrl: PLACEHOLDER,
    highlights: ["Triveni Sangam", "Akshayavat", "Bade Hanuman Ji", "Anand Bhavan"],
    intro: ["Home to the Triveni Sangam — where the Ganga, Yamuna and mystical Saraswati meet."],
    placesToVisit: [{ name: "Triveni Sangam", body: "Sacred confluence." }],
    temples: [{ name: "Bade Hanuman Ji", note: "A reclining Hanuman idol, unique in India." }],
    mapEmbedUrl: "https://www.google.com/maps?q=Prayagraj,India&output=embed",
    bestTimeToVisit: "November to February",
    gettingThere: "Prayagraj Airport (IXD)",
    tips: ["Carry dry clothes for the snan."],
    startingFromPrice: 7999,
    typicalDuration: "2 Days · 1 Night",
    rating: 4.8,
    reviewCount: 741,
    displayOrder: 3,
  },
  {
    slug: "mathura",
    name: "Mathura",
    state: "Uttar Pradesh",
    tagline: "Birthplace of Lord Krishna",
    summary: "Krishna Janmabhoomi, Dwarkadhish, Vishram Ghat.",
    heroImageUrl: PLACEHOLDER,
    highlights: ["Krishna Janmabhoomi", "Dwarkadhish", "Vishram Ghat", "Govardhan"],
    intro: ["Birthplace of Lord Krishna and one of the seven holiest cities of Hinduism."],
    placesToVisit: [{ name: "Vishram Ghat", body: "The main ghat on the Yamuna." }],
    temples: [{ name: "Shri Krishna Janmabhoomi", note: "Krishna's birthplace." }],
    mapEmbedUrl: "https://www.google.com/maps?q=Mathura,India&output=embed",
    bestTimeToVisit: "October to March",
    gettingThere: "Kheria Airport, Agra (~60 km)",
    tips: ["Combine with Vrindavan — only 12 km apart."],
    startingFromPrice: 6999,
    typicalDuration: "2 Days · 1 Night",
    rating: 4.8,
    reviewCount: 813,
    displayOrder: 4,
  },
  {
    slug: "vrindavan",
    name: "Vrindavan",
    state: "Uttar Pradesh",
    tagline: "The Land of Radha and Krishna",
    summary: "Banke Bihari, Prem Mandir, ISKCON, Nidhivan.",
    heroImageUrl: PLACEHOLDER,
    highlights: ["Banke Bihari", "Prem Mandir", "ISKCON", "Nidhivan"],
    intro: ["Where Krishna spent his childhood — a town alive with music and devotion."],
    placesToVisit: [{ name: "Nidhivan", body: "The site of Krishna's raas leela." }],
    temples: [{ name: "Banke Bihari Temple", note: "The most visited temple in Vrindavan." }],
    mapEmbedUrl: "https://www.google.com/maps?q=Vrindavan,India&output=embed",
    bestTimeToVisit: "October to March",
    gettingThere: "IGI Delhi (~150 km)",
    tips: ["Prem Mandir looks magical after sunset."],
    startingFromPrice: 7499,
    typicalDuration: "2 Days · 1 Night",
    rating: 4.9,
    reviewCount: 1105,
    displayOrder: 5,
  },
];

const packagesSeed = (destMap) => [
  {
    slug: "varanasi-classic",
    title: "Varanasi Classic Darshan",
    destinations: [destMap.varanasi],
    heroImageUrl: PLACEHOLDER,
    summary: "Kashi Vishwanath darshan, sunrise Ganga boat ride and evening aarti.",
    highlights: ["Kashi Vishwanath VIP darshan", "Sunrise boat ride", "Ganga Aarti reserved seating", "Sarnath tour"],
    duration: "3 Days · 2 Nights",
    nights: 2,
    price: 8999,
    originalPrice: 11999,
    badge: "Bestseller",
    inclusions: ["2 nights hotel", "Breakfast & dinner", "AC vehicle", "Temple guide"],
    exclusions: ["Flights", "Camera fees", "Personal expenses"],
    itinerary: [
      { day: 1, title: "Arrival & Ganga Aarti",     body: "Airport pickup and reserved-seat Ganga Aarti." },
      { day: 2, title: "Kashi Vishwanath & Sarnath",body: "VIP darshan and Sarnath tour." },
      { day: 3, title: "Walk & Departure",           body: "Guided old-city walk and drop." },
    ],
    hotels: [{ name: "Ganges Retreat", stars: 3, city: "Varanasi" }],
    meals: "Breakfast + Dinner",
    transportation: "AC sedan / SUV",
    isFeatured: true,
    rating: 4.9,
    reviewCount: 428,
  },
  {
    slug: "ayodhya-darshan",
    title: "Ayodhya Ram Mandir Yatra",
    destinations: [destMap.ayodhya],
    heroImageUrl: PLACEHOLDER,
    summary: "A soulful trail through the birthplace of Lord Rama.",
    highlights: ["Ram Janmabhoomi", "Hanuman Garhi", "Saryu Aarti", "Old-city walk"],
    duration: "3 Days · 2 Nights",
    nights: 2,
    price: 9499,
    originalPrice: 12499,
    badge: "New",
    inclusions: ["2 nights hotel", "Breakfast & dinner", "AC vehicle", "Local pandit"],
    exclusions: ["Flights", "Personal shopping"],
    itinerary: [
      { day: 1, title: "Arrival & Saryu Aarti",  body: "Check-in and evening aarti." },
      { day: 2, title: "Ram Janmabhoomi Circuit",body: "Ram Mandir, Hanuman Garhi, Kanak Bhawan." },
      { day: 3, title: "Nageshwarnath & Drop",   body: "Morning darshan and drop." },
    ],
    hotels: [{ name: "Saryu Residency", stars: 3, city: "Ayodhya" }],
    meals: "Breakfast + Dinner",
    transportation: "AC sedan / SUV",
    isFeatured: true,
    rating: 4.9,
    reviewCount: 312,
  },
  {
    slug: "triveni-sangam",
    title: "Prayagraj Triveni Sangam",
    destinations: [destMap.prayagraj],
    heroImageUrl: PLACEHOLDER,
    summary: "A holy dip at the confluence of the Ganga, Yamuna and mystical Saraswati.",
    highlights: ["Sangam boat ride", "Snan with pandit", "Akshayavat", "Bade Hanuman Ji"],
    duration: "2 Days · 1 Night",
    nights: 1,
    price: 6499,
    originalPrice: 8499,
    inclusions: ["1 night hotel", "Breakfast", "AC vehicle & boat", "Pandit"],
    exclusions: ["Flights", "Personal expenses"],
    itinerary: [
      { day: 1, title: "Sangam Snan & Temples", body: "Boat to Triveni, snan, Bade Hanuman Ji." },
      { day: 2, title: "Anand Bhavan & Drop",   body: "Morning tour and drop." },
    ],
    hotels: [{ name: "Prayag Residency", stars: 3, city: "Prayagraj" }],
    meals: "Breakfast",
    transportation: "AC sedan / SUV",
    isFeatured: false,
    rating: 4.8,
    reviewCount: 214,
  },
  {
    slug: "braj-parikrama",
    title: "Braj Parikrama — Mathura & Vrindavan",
    destinations: [destMap.mathura, destMap.vrindavan],
    heroImageUrl: PLACEHOLDER,
    summary: "Four-day yatra across Mathura, Vrindavan, Govardhan and Barsana.",
    highlights: ["Krishna Janmabhoomi", "Banke Bihari & Prem Mandir", "Govardhan Parikrama", "Barsana"],
    duration: "4 Days · 3 Nights",
    nights: 3,
    price: 12999,
    originalPrice: 16999,
    badge: "Popular",
    inclusions: ["3 nights hotel", "Breakfast & dinner", "AC vehicle", "Local guide"],
    exclusions: ["Flights", "Personal expenses"],
    itinerary: [
      { day: 1, title: "Arrive Mathura",      body: "Airport pickup and Vishram Ghat aarti." },
      { day: 2, title: "Mathura Temples",     body: "Krishna Janmabhoomi, Dwarkadhish, Gokul." },
      { day: 3, title: "Vrindavan Deep Dive", body: "Banke Bihari, Prem Mandir, ISKCON, Nidhivan." },
      { day: 4, title: "Govardhan & Barsana", body: "Parikrama drive and Barsana." },
    ],
    hotels: [
      { name: "Brij Vasundhara",           stars: 3, city: "Mathura" },
      { name: "Nidhi Van Sarovar Portico", stars: 4, city: "Vrindavan" },
    ],
    meals: "Breakfast + Dinner",
    transportation: "AC SUV / Tempo Traveller",
    isFeatured: true,
    rating: 4.9,
    reviewCount: 561,
  },
];

// Reusable boarding points across the sacred cities + a Delhi hub.
const pickupPointsSeed = [
  { name: "Varanasi Junction (Cantt) — Gate 1", city: "Varanasi", address: "Varanasi Cantt Railway Station, Varanasi", reportingTime: "06:30 AM", mapUrl: "https://www.google.com/maps?q=Varanasi+Junction" },
  { name: "Lal Bahadur Shastri Airport", city: "Varanasi", address: "Babatpur, Varanasi", reportingTime: "07:00 AM", mapUrl: "https://www.google.com/maps?q=Varanasi+Airport" },
  { name: "Ayodhya Dham Junction", city: "Ayodhya", address: "Ayodhya Dham Railway Station", reportingTime: "07:00 AM", mapUrl: "https://www.google.com/maps?q=Ayodhya+Dham+Junction" },
  { name: "Prayagraj Junction", city: "Prayagraj", address: "Prayagraj Junction Railway Station", reportingTime: "06:00 AM", mapUrl: "https://www.google.com/maps?q=Prayagraj+Junction" },
  { name: "Mathura Junction", city: "Mathura", address: "Mathura Junction Railway Station", reportingTime: "07:30 AM", mapUrl: "https://www.google.com/maps?q=Mathura+Junction" },
  { name: "Vrindavan — ISKCON Gate", city: "Vrindavan", address: "ISKCON Temple, Bhaktivedanta Swami Marg", reportingTime: "08:00 AM", mapUrl: "https://www.google.com/maps?q=ISKCON+Vrindavan" },
  { name: "Delhi — Kashmere Gate ISBT", city: "Delhi", address: "Kashmere Gate Inter State Bus Terminal, Delhi", reportingTime: "05:00 AM", mapUrl: "https://www.google.com/maps?q=Kashmere+Gate+ISBT" },
];

const couponsSeed = [
  {
    code: "WELCOME10",
    description: "10% off your first yatra (up to ₹1500).",
    type: "percent",
    value: 10,
    maxDiscount: 1500,
    minAmount: 5000,
    perUserLimit: 1,
    isActive: true,
  },
  {
    code: "SAVE500",
    description: "Flat ₹500 off on bookings above ₹8000.",
    type: "fixed",
    value: 500,
    minAmount: 8000,
    isActive: true,
  },
];

/** Create a staff user if one with that email doesn't already exist. */
async function ensureUser({ name, email, role, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`[seed] ${role} already exists → ${email} (skipping)`);
    return existing;
  }
  const u = new User({ name, email, role, emailVerified: true });
  await u.setPassword(password);
  await u.save();
  console.log(`[seed] ${role} created → ${email} / ${password}`);
  return u;
}

/**
 * Seed the database using the CURRENT mongoose connection (does not connect or
 * disconnect). Reused by both the CLI runner below and the one-time bootstrap
 * HTTP endpoint, so it must be side-effect-free w.r.t. the connection.
 */
export async function seedDatabase() {
  console.log("[seed] Wiping destinations, packages, pickup points & departures…");
  await Slot.deleteMany({});
  await PickupPoint.deleteMany({});
  await Package.deleteMany({});
  await Destination.deleteMany({});

  console.log("[seed] Inserting destinations…");
  const destDocs = await Destination.insertMany(destinationsSeed);
  const destMap = Object.fromEntries(destDocs.map((d) => [d.slug, d._id]));

  console.log("[seed] Inserting pickup points…");
  const pickupDocs = await PickupPoint.insertMany(pickupPointsSeed);
  const pickupByCity = pickupDocs.reduce((acc, p) => {
    (acc[p.city] ||= []).push(p._id);
    return acc;
  }, {});

  console.log("[seed] Inserting packages…");
  // Attach pickup points to each package by matching the cities it covers.
  const packages = packagesSeed(destMap).map((p) => {
    const cities = new Set((p.hotels || []).map((h) => h.city));
    const pickupPoints = [...cities].flatMap((c) => pickupByCity[c] || []);
    // Always include the Delhi hub as a convenience boarding option.
    pickupPoints.push(...(pickupByCity.Delhi || []));
    return { ...p, pickupPoints: [...new Set(pickupPoints.map(String))] };
  });
  const packageDocs = await Package.insertMany(packages);

  console.log("[seed] Creating upcoming departures (slots)…");
  const now = Date.now();
  const dayMs = 86_400_000;
  const slotDocs = packageDocs.flatMap((pkg) =>
    [12, 26, 40].map((offset) => ({
      package: pkg._id,
      date: new Date(now + offset * dayMs),
      capacity: 20,
      seatsBooked: 0,
      pickupPoints: pkg.pickupPoints,
      status: "open",
    }))
  );
  await Slot.insertMany(slotDocs);

  console.log("[seed] Inserting hotels…");
  await RoomInventory.deleteMany({}); // stale availability would outlive the hotels
  await Hotel.deleteMany({});
  // `create` (not insertMany) so the pre-save hook computes startingPrice —
  // without it every hotel would list as "from ₹0".
  const hotelDocs = await Hotel.create(
    hotelsSeed.map((h) => ({ ...h, destination: destMap[h.city.toLowerCase()] || null }))
  );
  console.log(`[seed] ${hotelDocs.length} hotels inserted`);

  console.log("[seed] Seeding sample coupon…");
  await Coupon.deleteMany({});
  await Coupon.insertMany(couponsSeed);

  console.log("[seed] Ensuring staff accounts…");
  await ensureUser({ name: "ViaTrip Admin",   email: "admin@viatrip.in",   role: "admin",   password: "ChangeMe@123" });
  await ensureUser({ name: "ViaTrip Manager", email: "manager@viatrip.in", role: "manager", password: "ChangeMe@123" });

  console.log("[seed] Seeding site content (hero, company info, footer)…");
  await SiteContent.updateOne(
    { key: "singleton" },
    { $set: siteContentSeed },
    { upsert: true }
  );

  console.log("[seed] Seeding FAQs…");
  await Faq.deleteMany({});
  await Faq.insertMany(faqSeed);

  console.log(`[seed] Done. env=${env.nodeEnv}`);
  return { ok: true };
}

/** CLI runner: connects, seeds, disconnects. Used by `npm run seed`. */
async function runCli() {
  await connectDB();
  await seedDatabase();
  await mongoose.disconnect();
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Site content — mirrors the old client config/data files. Edit here for the
// initial seed; after that, manage everything via the admin panel.
// ---------------------------------------------------------------------------
const siteContentSeed = {
  key: "singleton",
  brand: {
    name: "ViaTrip",
    tagline: "Sacred Journeys, Curated with Devotion",
    description: "Premium pilgrimage tours across India's most sacred destinations.",
    logoUrl: "",
    faviconUrl: "",
  },
  hero: {
    backgroundUrl: PLACEHOLDER,
    eyebrow: "Experience the Divine",
    headlineLead: "Begin Your",
    headlineAccent: "Sacred Journey",
    subtitle:
      "Explore the timeless beauty of Varanasi, Ayodhya, Prayagraj, Mathura and Vrindavan with carefully curated pilgrimage experiences designed for comfort, spirituality and unforgettable memories.",
    primaryCta: { label: "Explore Packages", href: "/packages" },
    secondaryCta: { label: "Talk to an Expert", href: "/contact" },
    searchDestinations: [
      { value: "varanasi", label: "Varanasi" },
      { value: "ayodhya", label: "Ayodhya" },
      { value: "prayagraj", label: "Prayagraj" },
      { value: "mathura", label: "Mathura" },
      { value: "vrindavan", label: "Vrindavan" },
    ],
    searchDurations: [
      { value: "2-3", label: "2 – 3 Days" },
      { value: "4-5", label: "4 – 5 Days" },
      { value: "6-8", label: "6 – 8 Days" },
      { value: "9+", label: "9+ Days" },
    ],
  },
  stats: [
    { value: "25K+", label: "Happy Pilgrims" },
    { value: "5", label: "Sacred Cities" },
    { value: "50+", label: "Curated Packages" },
    { value: "4.9", label: "Average Rating" },
  ],
  contact: {
    phone: "+91 98765 43210",
    phoneHref: "tel:+919876543210",
    email: "hello@viatrip.in",
    emailHref: "mailto:hello@viatrip.in",
    whatsapp: "+91 98765 43210",
    whatsappHref: "https://wa.me/919876543210",
    address: {
      line1: "3rd Floor, Sacred Tower",
      line2: "Assi Ghat Road",
      city: "Varanasi",
      state: "Uttar Pradesh",
      pincode: "221005",
      country: "India",
    },
    hours: "Mon – Sat · 9:00 AM to 8:00 PM IST",
    mapEmbedUrl: "https://www.google.com/maps?q=Varanasi,India&output=embed",
  },
  socials: {
    instagram: "https://instagram.com/viatrip",
    facebook: "https://facebook.com/viatrip",
    youtube: "https://youtube.com/@viatrip",
    twitter: "https://twitter.com/viatrip",
    whatsapp: "https://wa.me/919876543210",
  },
  footer: {
    intro:
      "ViaTrip curates premium pilgrimage journeys across India's most sacred destinations, blending devotion with modern comfort.",
    columns: [
      {
        title: "Explore",
        links: [
          { label: "Destinations", to: "/destinations" },
          { label: "Packages", to: "/packages" },
          { label: "Gallery", to: "/gallery" },
          { label: "About Us", to: "/about" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "Contact", to: "/contact" },
          { label: "Blog", to: "/blog" },
          { label: "Careers", to: "/careers" },
        ],
      },
      {
        title: "Support",
        links: [
          { label: "Help Center", to: "/help" },
          { label: "Booking Policy", to: "/policies/booking" },
          { label: "Cancellation & Refunds", to: "/policies/refunds" },
          { label: "Privacy Policy", to: "/policies/privacy" },
        ],
      },
    ],
    payments: ["Visa", "Mastercard", "UPI", "RuPay", "Razorpay"],
  },
  legal: {
    entity: "ViaTrip Journeys Pvt. Ltd.",
    gstin: "09AABCV1234A1Z5",
  },
  /**
   * Marketing sections. Seeded so the Website Manager opens Site Content and
   * sees the copy that's actually live, rather than blank fields — the client
   * carries the same text as a fallback, which would otherwise make the
   * dashboard look empty while the site renders fine.
   */
  navigation: [
    { name: "Home",         path: "/" },
    { name: "Destinations", path: "/destinations" },
    { name: "Packages",     path: "/packages" },
    { name: "Hotels",       path: "/hotels" },
    { name: "Gallery",      path: "/gallery" },
    { name: "About",        path: "/about" },
    { name: "Contact",      path: "/contact" },
  ],

  whyChooseUs: {
    eyebrow: "Why ViaTrip",
    title: "Pilgrimage, planned like a prayer",
    description:
      "We combine deep scriptural knowledge with modern comfort so every yatra feels effortless, meaningful and safe.",
    pillars: [
      { icon: "temple",  title: "VIP Darshan Access",        body: "Skip the queues at Kashi Vishwanath, Ram Mandir, Banke Bihari and more with reserved darshan slots arranged in advance." },
      { icon: "pandit",  title: "In-house Pandits & Pujaris", body: "Every itinerary is designed with panditji guidance so your rituals — snan, sankalp, aarti — are performed with authenticity." },
      { icon: "shield",  title: "Safe & Verified Stays",      body: "Hand-picked hotels near the temples, vetted for cleanliness, veg meals and quiet evenings after long darshan days." },
      { icon: "car",     title: "Sanitised AC Transport",     body: "Professional drivers, comfortable AC vehicles and door-to-door pickup — no auto-haggling, no last-minute surprises." },
      { icon: "support", title: "24×7 On-trip Support",       body: "A dedicated yatra manager on WhatsApp for the entire journey — from your first darshan to your last aarti." },
      { icon: "price",   title: "Transparent Pricing",        body: "Every rupee accounted for. No hidden fees, no forced shopping stops — just the pilgrimage you signed up for." },
    ],
  },

  process: {
    eyebrow: "How It Works",
    title: "Your sacred journey, in four gentle steps",
    description:
      "From your first click to the final aarti, we walk beside you every step of the way.",
    steps: [
      { number: "01", icon: "compass",  title: "Choose your destination",     body: "Pick a sacred city or a multi-city yatra that resonates with you." },
      { number: "02", icon: "calendar", title: "Select dates & package",      body: "Compare hand-crafted packages and lock in the dates that suit your family." },
      { number: "03", icon: "card",     title: "Book securely online",        body: "Reserve your yatra with a small advance. Razorpay-secured, refundable per policy." },
      { number: "04", icon: "sparkle",  title: "Travel with peace of mind",   body: "Meet your yatra manager on arrival — everything from darshan to dinner is handled." },
    ],
  },

  // NOTE: $set replaces this whole subdocument, so schema defaults do NOT
  // apply on re-seed — the cancellation slabs must be listed explicitly here.
  booking: {
    taxPercent: 5,
    advancePercent: 25,
    currency: "INR",
    requireEmailVerification: true,
    requirePhoneVerification: false,
    autoApproveRefunds: true,
    cancellationRules: [
      { daysBefore: 15, deductionType: "percent", deductionValue: 0,   label: "15+ days before departure — full refund" },
      { daysBefore: 7,  deductionType: "percent", deductionValue: 50,  label: "7–14 days before departure — 50% refund" },
      { daysBefore: 0,  deductionType: "percent", deductionValue: 100, label: "Less than 7 days before departure — non-refundable" },
    ],
  },
  policies: {
    helpCenter:
      "Welcome to the ViaTrip Help Center.\n\nNeed assistance with a booking, payment, or your yatra? Our support team is available Monday to Saturday, 9:00 AM to 8:00 PM IST.\n\nCall or WhatsApp us using the numbers on our Contact page, or email hello@viatrip.in and we'll respond within a few hours.\n\nCommon topics: booking a package, rescheduling, cancellations & refunds, payment issues, and guide assistance. For anything else, just reach out — a real person will help you.",
    booking:
      "Booking Policy\n\n1. A booking is confirmed once the advance payment (25% of the total) is received via our secure Razorpay gateway.\n2. The remaining balance is due 15 days before the departure date.\n3. Prices are per person on twin-sharing basis unless stated otherwise on the package.\n4. All bookings are subject to availability at the time of payment.\n5. Government-issued ID is mandatory for every traveller at the time of the yatra.\n6. ViaTrip reserves the right to reschedule a departure due to weather, temple closures, or events beyond our control — in which case you may choose an alternative date or a full refund.",
    refunds:
      "Cancellation & Refund Policy\n\nCancellations are calculated from the package departure date:\n\n• 15 days or more before departure — full refund (100%).\n• 14 to 7 days before departure — 50% refund.\n• Less than 7 days before departure — no refund.\n\nHow refunds work:\n1. Email hello@viatrip.in with your booking reference to request a cancellation.\n2. Approved refunds are processed back to your original payment method via Razorpay.\n3. Refunds are initiated within 24 hours of approval and typically reflect in 5–7 business days depending on your bank.\n\nIf ViaTrip cancels a departure, you receive a full refund regardless of timing, or you may move to another date at no cost.",
    terms:
      "Terms & Conditions\n\nBy using ViaTrip and booking a yatra, you agree to the following:\n\n1. You must provide accurate personal and traveller details.\n2. Payments are processed securely through Razorpay; ViaTrip does not store your card details.\n3. Packages, prices, and itineraries may be updated; the price shown at the time of a confirmed booking is honoured.\n4. Travellers must follow temple etiquette, local laws, and the guidance of the ViaTrip yatra manager.\n5. ViaTrip is not liable for delays or changes caused by weather, transport, temple authorities, or events beyond our control.\n6. These terms are governed by the laws of India, with jurisdiction in Varanasi, Uttar Pradesh.",
    privacy:
      "Privacy Policy\n\nYour trust matters to us.\n\n1. We collect only the information needed to serve your booking: name, contact details, traveller details, and (for guides) verification documents.\n2. Payment information is handled entirely by Razorpay — we never see or store your card or bank details.\n3. We never sell your personal data. We share details only with the service providers required to deliver your yatra (hotels, transport, guides).\n4. Guide verification documents (including Aadhaar) are visible only to ViaTrip admins for verification and are never made public.\n5. You may request access to, correction of, or deletion of your data by emailing hello@viatrip.in.",
  },
};

const faqSeed = [
  { order: 1, question: "Are VIP darshan slots really guaranteed?", answer: "Yes. We coordinate directly with temple trusts for reserved darshan windows. If a temple is closed on your travel day due to a religious event, we reschedule your visit at no extra cost." },
  { order: 2, question: "Is the food strictly vegetarian?", answer: "Every stay and restaurant on our itineraries is pure vegetarian. Sattvic and Jain meal preferences can be requested during booking." },
  { order: 3, question: "Can I customise the itinerary?", answer: "Absolutely. Every package can be tailored — extra days, additional temples, private vehicle upgrades or family-only groups. Talk to our yatra advisor after booking." },
  { order: 4, question: "What is the cancellation policy?", answer: "Free cancellation up to 15 days before departure with a full refund. 50% refund between 14 and 7 days. No refund within 7 days of the yatra start date." },
  { order: 5, question: "How do I pay?", answer: "We use Razorpay for all payments — UPI, cards, netbanking, wallets and EMI are all supported. A 25% advance secures your booking; the balance is due 15 days before departure." },
  { order: 6, question: "Do you accommodate senior citizens with mobility needs?", answer: "Yes. We offer wheelchair support, ground-floor rooms and shorter darshan routes for senior pilgrims. Mention any medical needs at the time of booking." },
];

// Only auto-run when invoked directly (`node src/scripts/seed.js`), NOT when
// imported by the bootstrap endpoint.
const invokedDirectly = process.argv[1] && process.argv[1].includes("seed.js");
if (invokedDirectly) {
  runCli().catch((err) => {
    console.error("[seed] failed:", err);
    process.exit(1);
  });
}
