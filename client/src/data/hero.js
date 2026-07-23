import images from "../assets/images";

const hero = {
  background: images.hero,
  eyebrow: "Experience the Divine",
  headline: {
    lead: "Begin Your",
    accent: "Sacred Journey",
  },
  subtitle:
    "Explore the timeless beauty of Varanasi, Ayodhya, Prayagraj, Mathura and Vrindavan with carefully curated pilgrimage experiences designed for comfort, spirituality and unforgettable memories.",

  primaryCta: { label: "Explore Packages", href: "/packages" },
  secondaryCta: { label: "Talk to an Expert", href: "/contact" },

  search: {
    destinations: [
      { value: "varanasi", label: "Varanasi" },
      { value: "ayodhya", label: "Ayodhya" },
      { value: "prayagraj", label: "Prayagraj" },
      { value: "mathura", label: "Mathura" },
      { value: "vrindavan", label: "Vrindavan" },
    ],
    durations: [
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
    { value: "4.9★", label: "Average Rating" },
  ],
};

export default hero;
