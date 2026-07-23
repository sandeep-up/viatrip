/**
 * Central source of truth for company-wide information.
 * Change values here — they flow through the whole site.
 */

const site = {
  name: "ViaTrip",
  tagline: "Sacred Journeys, Curated with Devotion",
  description:
    "Premium pilgrimage tours across India's most sacred destinations.",

  contact: {
    phone: "+91 9277147483",
    phoneHref: "tel:+919277147483",
    email: "viatriptravel12@gmail.com",
    emailHref: "mailto:viatriptravel12@gmail.com",
    whatsapp: "+91 9277147483",
    whatsappHref: "https://wa.me/919277147483",
    address: {
      city: "Varanasi",
      state: "Uttar Pradesh",
      country: "India",
    },
    hours: "Mon – Sat · 9:00 AM to 8:00 PM IST",
  },

  socials: {
    instagram: "https://instagram.com/viatrip_holidays",
    facebook: "https://facebook.com/viatrip",
    youtube: "https://youtube.com/@viatrip",
    twitter: "https://twitter.com/viatrip",
  },

  legal: {
    copyrightYear: new Date().getFullYear(),
    entity: "ViaTrip Journeys Pvt. Ltd.",
  },
};

export default site;
