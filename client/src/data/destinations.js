import images from "../assets/images";

/**
 * Destination catalog — one entry per sacred city.
 *
 * Fields:
 *  - Card-level: slug, name, state, tagline, summary, image, highlights,
 *    startingFrom, duration, rating, reviewCount
 *  - Detail-page: intro (long-form paragraphs), placesToVisit,
 *    temples, mapEmbedUrl, bestTimeToVisit, gettingThere, tips
 *
 * Adding a new destination = append an object below and drop its image into
 * assets/images/destinations/. Nothing else in the codebase needs to change.
 */

const destinations = [
  {
    slug: "varanasi",
    name: "Varanasi",
    state: "Uttar Pradesh",
    tagline: "The Eternal City on the Ganges",
    summary:
      "Witness the sacred Ganga Aarti at Dashashwamedh Ghat, walk through the winding lanes of Kashi and seek blessings at the Kashi Vishwanath Temple.",
    image: images.destinations.varanasi,
    highlights: [
      "Kashi Vishwanath Temple",
      "Ganga Aarti at Dashashwamedh Ghat",
      "Sarnath Buddhist Site",
      "Boat ride at sunrise",
    ],
    startingFrom: 3999,
    duration: "3 Days · 2 Nights",
    rating: 4.9,
    reviewCount: 1284,

    intro: [
      "Older than history, older than tradition, older even than legend — Mark Twain's words still ring true for Varanasi. The city sits on a curve of the Ganga where sunrise turns the ghats gold and the air fills with temple bells.",
      "A pilgrimage here is unlike any other: crowded ghats and quiet alleys, spice-scented markets and centuries-old temples, all held together by the eternal river.",
    ],
    placesToVisit: [
      { name: "Dashashwamedh Ghat", body: "The main ghat and stage for the world-famous Ganga Aarti at dusk." },
      { name: "Manikarnika Ghat", body: "One of the holiest cremation sites — a place of profound reflection." },
      { name: "Assi Ghat", body: "A calm ghat perfect for sunrise darshan and yoga sessions." },
      { name: "Sarnath", body: "Where the Buddha gave his first sermon, a short drive from the city." },
    ],
    temples: [
      { name: "Kashi Vishwanath Temple", note: "One of the twelve Jyotirlingas dedicated to Lord Shiva." },
      { name: "Sankat Mochan Hanuman Temple", note: "Founded by the poet-saint Tulsidas." },
      { name: "Durga Mandir", note: "Also known as the Monkey Temple, dedicated to Goddess Durga." },
      { name: "Annapurna Devi Temple", note: "Adjacent to Kashi Vishwanath — the goddess of food and nourishment." },
    ],
    mapEmbedUrl:
      "https://www.google.com/maps?q=Varanasi,India&output=embed",
    bestTimeToVisit: "October to March",
    gettingThere: "Lal Bahadur Shastri International Airport (VNS), 25 km from the ghats.",
    tips: [
      "Attend the sunrise boat ride before the morning aarti for the calmest atmosphere.",
      "Wear modest clothing when visiting temples.",
      "Carry a small light bag — the ghat lanes are narrow and packed.",
    ],
  },

  {
    slug: "ayodhya",
    name: "Ayodhya",
    state: "Uttar Pradesh",
    tagline: "Birthplace of Lord Rama",
    summary:
      "Visit the majestic Ram Mandir, take a dip in the holy Saryu River and experience the divine energy of Ram Ki Paidi at dusk.",
    image: images.destinations.ayodhya,
    highlights: [
      "Shri Ram Janmabhoomi Mandir",
      "Hanuman Garhi",
      "Saryu Ghat Aarti",
      "Kanak Bhawan",
    ],
    startingFrom: 3500,
    duration: "3 Days · 2 Nights",
    rating: 4.9,
    reviewCount: 962,

    intro: [
      "Ayodhya, the eternal city of Lord Rama, has been reborn as one of India's most important pilgrimage centres. The magnificent Ram Mandir at Ram Janmabhoomi draws millions who come to feel the divine presence of Shri Ram.",
      "Beyond the main temple, Ayodhya is a city of quiet devotion — ghats along the Saryu, ancient temples in every lane, and evenings that end with lamps floating on the river.",
    ],
    placesToVisit: [
      { name: "Ram Ki Paidi", body: "Riverside steps that host mass aartis on festival evenings." },
      { name: "Guptar Ghat", body: "Believed to be where Lord Rama took jal samadhi." },
      { name: "Treta Ke Thakur", body: "An ancient temple with idols carved from a single black stone." },
      { name: "Nageshwarnath Temple", body: "Said to have been built by Lord Rama's son, Kush." },
    ],
    temples: [
      { name: "Shri Ram Janmabhoomi Mandir", note: "The grand temple at Lord Rama's birthplace." },
      { name: "Hanuman Garhi", note: "Perched on a hill, reached by 76 steps." },
      { name: "Kanak Bhawan", note: "A gilded temple believed to be a gift from Kaikeyi to Sita." },
      { name: "Dashrath Mahal", note: "The palace of King Dashrath, Lord Rama's father." },
    ],
    mapEmbedUrl:
      "https://www.google.com/maps?q=Ayodhya,India&output=embed",
    bestTimeToVisit: "October to March; avoid summer peaks",
    gettingThere: "Maharshi Valmiki International Airport, Ayodhya (AYJ).",
    tips: [
      "Book Ram Mandir VIP darshan in advance — walk-ins can wait several hours.",
      "Evenings at Ram Ki Paidi are cooler and more atmospheric than mornings.",
    ],
  },

  {
    slug: "prayagraj",
    name: "Prayagraj",
    state: "Uttar Pradesh",
    tagline: "The Sangam of Three Sacred Rivers",
    summary:
      "Take a holy dip at the confluence of the Ganga, Yamuna and mythical Saraswati, and explore the historic Akshayavat and Bade Hanuman Ji.",
    image: images.destinations.prayagraj,
    highlights: [
      "Triveni Sangam boat ride",
      "Akshayavat & Patalpuri",
      "Bade Hanuman Ji Temple",
      "Anand Bhavan",
    ],
    startingFrom: 2500,
    duration: "2 Days · 1 Night",
    rating: 4.8,
    reviewCount: 741,

    intro: [
      "Prayagraj, formerly Allahabad, is home to the Triveni Sangam — the confluence where the Ganga, Yamuna and mystical Saraswati rivers meet. A holy dip here is believed to wash away lifetimes of karma.",
      "Every twelve years, the city hosts the Kumbh Mela — the largest peaceful gathering on Earth. Even in ordinary years, Prayag holds a quiet, ancient power.",
    ],
    placesToVisit: [
      { name: "Triveni Sangam", body: "The sacred confluence — reached by short boat rides from the ghat." },
      { name: "Akshayavat", body: "The 'indestructible tree' inside Allahabad Fort, guarded by Vishnu." },
      { name: "Anand Bhavan", body: "The ancestral home of the Nehru family, now a museum." },
      { name: "Khusro Bagh", body: "A Mughal-era garden with beautifully carved tombs." },
    ],
    temples: [
      { name: "Bade Hanuman Ji", note: "A reclining Hanuman idol, unique in India." },
      { name: "Mankameshwar Temple", note: "An ancient Shiva temple near the Yamuna bank." },
      { name: "Alopi Devi Temple", note: "One of the 51 Shakti Peethas." },
    ],
    mapEmbedUrl:
      "https://www.google.com/maps?q=Prayagraj,India&output=embed",
    bestTimeToVisit: "November to February",
    gettingThere: "Prayagraj Airport (IXD), 12 km from the city centre.",
    tips: [
      "Carry a set of dry clothes for after the snan at Sangam.",
      "Boat prices are fixed — insist on the official rate card.",
    ],
  },

  {
    slug: "mathura",
    name: "Mathura",
    state: "Uttar Pradesh",
    tagline: "Birthplace of Lord Krishna",
    summary:
      "Explore the Krishna Janmabhoomi, wander through Vishram Ghat and lose yourself in the temple bells of Dwarkadhish.",
    image: images.destinations.mathura,
    highlights: [
      "Shri Krishna Janmabhoomi",
      "Dwarkadhish Temple",
      "Vishram Ghat Aarti",
      "Govardhan Parikrama",
    ],
    startingFrom: 2999,
    duration: "2 Days · 1 Night",
    rating: 4.8,
    reviewCount: 813,

    intro: [
      "Mathura is the birthplace of Lord Krishna and one of the seven holiest cities of Hinduism. Its ghats, temples and narrow markets pulse with the joy of Krishna bhakti.",
      "A visit to Mathura is incomplete without spending time in nearby Vrindavan, Gokul, Barsana and Govardhan — the entire Braj region is Krishna's playground.",
    ],
    placesToVisit: [
      { name: "Vishram Ghat", body: "The main ghat on the Yamuna, said to be where Krishna rested after slaying Kansa." },
      { name: "Kans Qila", body: "An ancient fort with sweeping views of the Yamuna." },
      { name: "Govardhan Hill", body: "The sacred hill lifted by Krishna — a 21 km parikrama route." },
      { name: "Barsana", body: "Radha Rani's birthplace and home to the famous Lathmar Holi." },
    ],
    temples: [
      { name: "Shri Krishna Janmabhoomi", note: "The sacred temple complex at Krishna's birthplace." },
      { name: "Dwarkadhish Temple", note: "Mathura's principal temple, famous for its swings festival." },
      { name: "Radha Rani Temple, Barsana", note: "Perched on Brahma Giri Hill." },
      { name: "Nand Bhavan, Gokul", note: "The home of Krishna's foster parents." },
    ],
    mapEmbedUrl:
      "https://www.google.com/maps?q=Mathura,India&output=embed",
    bestTimeToVisit: "October to March; Janmashtami & Holi are peak periods",
    gettingThere: "Nearest airport: Kheria Airport, Agra (~60 km).",
    tips: [
      "Combine Mathura with Vrindavan — they're only 12 km apart.",
      "Govardhan Parikrama is best done early morning; carry water.",
    ],
  },

  {
    slug: "vrindavan",
    name: "Vrindavan",
    state: "Uttar Pradesh",
    tagline: "The Land of Radha and Krishna",
    summary:
      "Sing along at Banke Bihari, feel the tranquility of Prem Mandir at night and follow the trail of Krishna's leelas.",
    image: images.destinations.vrindavan,
    highlights: [
      "Banke Bihari Temple",
      "Prem Mandir",
      "ISKCON Vrindavan",
      "Nidhivan",
    ],
    startingFrom: 2999,
    duration: "2 Days · 1 Night",
    rating: 4.9,
    reviewCount: 1105,

    intro: [
      "Vrindavan, where Krishna spent his childhood, is a town where every leaf is said to remember his laughter. Its temples, ashrams and kunjs are alive with music, chanting and the sweet fragrance of tulsi.",
      "Whether it's the joyful darshan at Banke Bihari or the marble grandeur of Prem Mandir at night, Vrindavan offers moments of pure devotion.",
    ],
    placesToVisit: [
      { name: "Nidhivan", body: "A mysterious grove closed after evening aarti — the site of Krishna's raas leela." },
      { name: "Seva Kunj", body: "Believed to be where Krishna beautified Radha." },
      { name: "Keshi Ghat", body: "A quiet ghat with a spectacular sunset boat ride." },
      { name: "Radha Kund", body: "A sacred pond that Radha herself is said to have dug." },
    ],
    temples: [
      { name: "Banke Bihari Temple", note: "The most visited temple in Vrindavan — famous for jhankis." },
      { name: "Prem Mandir", note: "A marble temple built by Jagadguru Kripaluji Maharaj." },
      { name: "ISKCON Vrindavan", note: "The Krishna-Balaram Mandir founded by Srila Prabhupada." },
      { name: "Radha Raman Temple", note: "Ancient temple housing a swayambhu Krishna deity." },
    ],
    mapEmbedUrl:
      "https://www.google.com/maps?q=Vrindavan,India&output=embed",
    bestTimeToVisit: "October to March; Janmashtami & Holi are especially divine",
    gettingThere: "Nearest airport: IGI Delhi (~150 km) or Agra Kheria (~80 km).",
    tips: [
      "Prem Mandir looks magical after sunset — plan your visit for the light show.",
      "Banke Bihari darshan can get crowded — early morning is calmer.",
    ],
  },
];

/** Find a single destination by slug. */
export function findDestinationBySlug(slug) {
  return destinations.find((d) => d.slug === slug) || null;
}

export default destinations;
