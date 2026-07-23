/**
 * "Why Choose ViaTrip" pillars.
 * Icons are string keys resolved inside the component to a react-icons
 * component — keeps this file JSON-serializable (easy to migrate to the CMS/API later).
 */

const whyChooseUs = {
  eyebrow: "Why ViaTrip",
  title: "Pilgrimage, planned like a prayer",
  description:
    "We combine deep scriptural knowledge with modern comfort so every yatra feels effortless, meaningful and safe.",

  pillars: [
    {
      icon: "temple",
      title: "VIP Darshan Access",
      body: "Skip the queues at Kashi Vishwanath, Ram Mandir, Banke Bihari and more with reserved darshan slots arranged in advance.",
    },
    {
      icon: "pandit",
      title: "In-house Pandits & Pujaris",
      body: "Every itinerary is designed with panditji guidance so your rituals — snan, sankalp, aarti — are performed with authenticity.",
    },
    {
      icon: "shield",
      title: "Safe & Verified Stays",
      body: "Hand-picked hotels near the temples, vetted for cleanliness, veg meals and quiet evenings after long darshan days.",
    },
    {
      icon: "car",
      title: "Sanitised AC Transport",
      body: "Professional drivers, comfortable AC vehicles and door-to-door pickup — no auto-haggling, no last-minute surprises.",
    },
    {
      icon: "support",
      title: "24×7 On-trip Support",
      body: "A dedicated yatra manager on WhatsApp for the entire journey — from your first darshan to your last aarti.",
    },
    {
      icon: "price",
      title: "Transparent Pricing",
      body: "Every rupee accounted for. No hidden fees, no forced shopping stops — just the pilgrimage you signed up for.",
    },
  ],
};

export default whyChooseUs;
