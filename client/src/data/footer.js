/**
 * Footer link columns.
 * External URLs live in `config/site.js` — this file only concerns navigation.
 */

const footer = {
  intro:
    "ViaTrip curates premium pilgrimage journeys across Uttar Pradesh's most sacred destinations, blending devotion with modern comfort.",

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
        { label: "Press", to: "/press" },
      ],
    },
    {
      title: "Support",
      links: [
        { label: "Help Center", to: "/help" },
        { label: "Booking Policy", to: "/policies/booking" },
        { label: "Cancellation & Refunds", to: "/policies/refunds" },
        { label: "Terms & Conditions", to: "/policies/terms" },
        { label: "Privacy Policy", to: "/policies/privacy" },
      ],
    },
  ],

  payments: ["Visa", "Mastercard", "UPI", "RuPay", "Razorpay"],
};

export default footer;
