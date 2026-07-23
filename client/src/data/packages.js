import images from "../assets/images";

/**
 * Curated pilgrimage packages.
 *
 * A package always ties back to one or more destinations via `destinationSlugs`,
 * so the destination page can filter this list without hard-coding anything.
 * The itinerary / hotels / meals / transportation fields fully drive the
 * detail page — no per-package templates required.
 */

const packages = [
  {
    slug: "varanasi-classic",
    title: "Varanasi Classic Darshan",
    destinationSlugs: ["varanasi"],
    image: images.packages["varanasi-classic"],
    duration: "3 Days · 2 Nights",
    nights: 2,
    price: 3999,
    originalPrice: 5999,
    badge: "Bestseller",
    rating: 4.9,
    reviewCount: 428,
    summary:
      "Kashi Vishwanath darshan, sunrise Ganga boat ride and the majestic evening aarti — the essential Varanasi experience.",
    highlights: [
      "Kashi Vishwanath VIP darshan",
      "Sunrise boat ride at Assi Ghat",
      "Ganga Aarti reserved seating",
      "Sarnath half-day tour",
    ],
    inclusions: [
      "2 nights in a 3-star riverside hotel",
      "Daily breakfast & dinner (pure veg)",
      "AC vehicle with driver",
      "English-speaking temple guide",
      "All temple entry & aarti passes",
      "Boat ride charges & pandit fees",
    ],
    exclusions: [
      "Flights and personal expenses",
      "Camera fees at temples",
      "Room service, laundry & tips",
      "Anything not listed in inclusions",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrival & Evening Ganga Aarti",
        body: "Airport pickup, hotel check-in and rest. Evening visit to Dashashwamedh Ghat for the world-famous Ganga Aarti with reserved seating.",
      },
      {
        day: 2,
        title: "Kashi Vishwanath & Sarnath",
        body: "Sunrise boat ride at Assi Ghat, followed by VIP darshan at Kashi Vishwanath. Afternoon trip to Sarnath — the Dhamek Stupa, museum and monasteries.",
      },
      {
        day: 3,
        title: "Walk Through Kashi & Departure",
        body: "Guided walk through the old city and temple lanes, brunch at a heritage café and airport drop.",
      },
    ],
    hotels: [
      { name: "Ganges Retreat", stars: 3, city: "Varanasi" },
      { name: "Kashi Heritage Inn (alt.)", stars: 3, city: "Varanasi" },
    ],
    meals: "Breakfast + Dinner",
    transportation: "AC sedan / SUV",
  },
  {
    slug: "ayodhya-darshan",
    title: "Ayodhya Ram Mandir Yatra",
    destinationSlugs: ["ayodhya"],
    image: images.packages["ayodhya-darshan"],
    duration: "3 Days · 2 Nights",
    nights: 2,
    price: 3500,
    originalPrice: 5500,
    badge: "New",
    rating: 4.9,
    reviewCount: 312,
    summary:
      "A soulful trail through the birthplace of Lord Rama — from Ram Janmabhoomi to Hanuman Garhi and the Saryu ghats.",
    highlights: [
      "Shri Ram Janmabhoomi Mandir darshan",
      "Hanuman Garhi & Kanak Bhawan",
      "Saryu Ghat evening aarti",
      "Guided old-city walk",
    ],
    inclusions: [
      "2 nights in a heritage-style stay",
      "Daily breakfast & dinner (pure veg)",
      "AC vehicle with driver",
      "Local pandit for rituals",
      "Temple entry & darshan assistance",
    ],
    exclusions: ["Flights", "Personal shopping", "Anything not listed"],
    itinerary: [
      { day: 1, title: "Arrival & Saryu Aarti",       body: "Airport / station pickup, hotel check-in, evening aarti at Ram Ki Paidi." },
      { day: 2, title: "Ram Janmabhoomi Darshan",     body: "Full-day temple circuit — Ram Mandir, Hanuman Garhi, Kanak Bhawan, Dashrath Mahal." },
      { day: 3, title: "Nageshwarnath & Departure",   body: "Morning darshan at Nageshwarnath temple, brunch and drop." },
    ],
    hotels: [{ name: "Saryu Residency", stars: 3, city: "Ayodhya" }],
    meals: "Breakfast + Dinner",
    transportation: "AC sedan / SUV",
  },
  {
    slug: "triveni-sangam",
    title: "Prayagraj Triveni Sangam",
    destinationSlugs: ["prayagraj"],
    image: images.packages["triveni-sangam"],
    duration: "2 Days · 1 Night",
    nights: 1,
    price: 2500,
    originalPrice: 4999,
    rating: 4.8,
    reviewCount: 214,
    summary:
      "A holy dip at the confluence of the Ganga, Yamuna and mystical Saraswati — the sacred heart of Prayag.",
    highlights: [
      "Boat ride to Triveni Sangam",
      "Snan (holy dip) with pandit guidance",
      "Akshayavat & Patalpuri temple",
      "Bade Hanuman Ji darshan",
    ],
    inclusions: [
      "1 night in a 3-star hotel",
      "Breakfast included",
      "AC vehicle & boat charges",
      "Pandit for sankalp & snan",
    ],
    exclusions: ["Flights", "Personal expenses", "Anything not listed"],
    itinerary: [
      { day: 1, title: "Sangam Snan & Temples", body: "Boat to Triveni Sangam for snan, Akshayavat inside the fort, Bade Hanuman Ji darshan." },
      { day: 2, title: "Anand Bhavan & Departure", body: "Morning visit to Anand Bhavan and Khusro Bagh, brunch and drop." },
    ],
    hotels: [{ name: "Prayag Residency", stars: 3, city: "Prayagraj" }],
    meals: "Breakfast",
    transportation: "AC sedan / SUV",
  },
  {
    slug: "braj-parikrama",
    title: "Braj Parikrama — Mathura & Vrindavan",
    destinationSlugs: ["mathura", "vrindavan"],
    image: images.packages["braj-parikrama"],
    duration: "4 Days · 3 Nights",
    nights: 3,
    price: 2999,
    originalPrice: 5999,
    badge: "Popular",
    rating: 4.9,
    reviewCount: 561,
    summary:
      "Follow the footsteps of Lord Krishna across Mathura, Vrindavan, Govardhan and Barsana on this immersive four-day yatra.",
    highlights: [
      "Krishna Janmabhoomi & Dwarkadhish",
      "Banke Bihari & Prem Mandir",
      "Govardhan Parikrama",
      "Barsana Radha Rani temple",
    ],
    inclusions: [
      "3 nights in a 3-star hotel",
      "Daily breakfast & dinner (pure veg)",
      "AC vehicle with driver",
      "Local guide across all temples",
      "Parikrama support vehicle",
    ],
    exclusions: ["Flights", "Personal expenses", "Anything not listed"],
    itinerary: [
      { day: 1, title: "Arrive Mathura",           body: "Airport pickup, Vishram Ghat aarti and rest." },
      { day: 2, title: "Mathura Temples",          body: "Krishna Janmabhoomi, Dwarkadhish, Kans Qila and Gokul." },
      { day: 3, title: "Vrindavan Deep Dive",      body: "Banke Bihari, Prem Mandir, ISKCON, Nidhivan and Keshi Ghat sunset." },
      { day: 4, title: "Govardhan & Barsana",      body: "Parikrama drive around Govardhan, then Barsana Radha Rani darshan, brunch and drop." },
    ],
    hotels: [
      { name: "Brij Vasundhara", stars: 3, city: "Mathura" },
      { name: "Nidhi Van Sarovar Portico", stars: 4, city: "Vrindavan" },
    ],
    meals: "Breakfast + Dinner",
    transportation: "AC SUV / Tempo Traveller",
  },
  {
  slug: "custom-yatra",
  title: "Customized Spiritual Yatra",
  destinationSlugs: [
    "varanasi",
    "ayodhya",
    "prayagraj",
    "mathura",
    "vrindavan",
  ],
  image: images.packages["custom-yatra"],
  duration: "Flexible",
  nights: 0,
  price: 0,
  originalPrice: null,
  priceOnRequest: true, // no fixed price — cards/detail page show "On Request" and route to /contact instead of checkout
  badge: "Fully Customizable",
  rating: 5.0,
  reviewCount: 0,
  summary:
    "Design your own spiritual journey across Uttar Pradesh. Choose your destinations, travel dates, hotel category, transportation, and budget while our travel experts create a personalized pilgrimage experience just for you.",

  highlights: [
    "Choose any combination of destinations",
    "Flexible travel dates",
    "Hotel options from budget to luxury",
    "Private cab or tempo traveller",
    "Customized itinerary",
    "Dedicated travel advisor",
  ],

  inclusions: [
    "Personalized itinerary planning",
    "Dedicated travel consultant",
    "Flexible hotel selection",
    "Custom transportation options",
    "Temple darshan assistance",
    "24×7 travel support",
  ],

  exclusions: [
    "Depends on the final itinerary",
    "Flights or train tickets (unless requested)",
    "Personal expenses",
    "Anything not mentioned in the final quotation",
  ],

  itinerary: [
    {
      day: 1,
      title: "Plan Your Journey",
      body:
        "Share your preferred destinations, number of travelers, travel dates, hotel category, transportation requirements, and budget. Our team will prepare a customized itinerary and quotation tailored to your needs.",
    },
  ],

  hotels: [
    {
      name: "As per your preference",
      stars: 3,
      city: "Multiple Destinations",
    },
  ],

  meals: "Customizable",

  transportation: "As per your preference",
},
];

/** Find a single package by slug. */
export function findPackageBySlug(slug) {
  return packages.find((p) => p.slug === slug) || null;
}

export default packages;
