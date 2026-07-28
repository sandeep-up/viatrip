/**
 * Hotel seed data — realistic properties across the sacred cities ViaTrip
 * serves, so the Hotels section has something to show on a fresh install.
 *
 * Image URLs point at Unsplash's CDN (the same source the rest of the seed
 * uses). Replace them with real photography before going live.
 */

const IMG = (id, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

// Shared refund slabs: free 7+ days out, half back inside a week, nothing
// within 48 hours. Stricter than the tour default — rooms held overnight are
// far harder to resell late.
const STAY_RULES = [
  { daysBefore: 7, deductionType: "percent", deductionValue: 0,   label: "7+ days before check-in — full refund" },
  { daysBefore: 2, deductionType: "percent", deductionValue: 50,  label: "2–6 days before check-in — 50% refund" },
  { daysBefore: 0, deductionType: "percent", deductionValue: 100, label: "Within 48 hours — non-refundable" },
];

const BASE_AMENITIES = ["Free WiFi", "Power Backup", "24×7 Reception", "Hot Water", "Housekeeping"];

const hotelsSeed = [
  {
    slug: "ganges-retreat-varanasi",
    name: "Ganges Retreat",
    city: "Varanasi",
    state: "Uttar Pradesh",
    address: "Near Dashashwamedh Ghat, Godowlia",
    pincode: "221001",
    starRating: 3,
    heroImageUrl: IMG("1566073771259-6a8506099945"),
    galleryImageUrls: [IMG("1618773928121-c32242e63f39"), IMG("1590490360182-c33d57733427"), IMG("1582719478250-c89cae4dc85b")],
    summary: "A calm riverside stay two minutes' walk from Dashashwamedh Ghat, built for early-morning aarti.",
    description:
      "Ganges Retreat sits inside the old city lanes, close enough to hear the evening aarti bells. Rooms are simple and spotless, the kitchen is strictly vegetarian, and the rooftop looks straight out over the river.",
    highlights: ["2 min walk to Dashashwamedh Ghat", "Rooftop Ganga view", "Pure veg kitchen", "Boat rides arranged"],
    amenities: [...BASE_AMENITIES, "Rooftop Restaurant", "Airport Pickup", "Laundry", "Luggage Storage"],
    pureVegOnly: true,
    sattvicFoodAvailable: true,
    walkingDistanceToTemple: true,
    templeShuttleAvailable: false,
    tags: ["Pilgrim Favourite", "Budget"],
    nearby: [
      { name: "Dashashwamedh Ghat", distanceKm: 0.2, type: "ghat" },
      { name: "Kashi Vishwanath Temple", distanceKm: 0.8, type: "temple" },
      { name: "Varanasi Junction", distanceKm: 4.5, type: "station" },
    ],
    roomTypes: [
      {
        code: "standard-ac", name: "Standard AC Room",
        description: "Cosy double with air conditioning and an attached bathroom.",
        maxOccupancy: 2, bedType: "1 Queen Bed", sizeSqft: 160,
        amenities: ["AC", "TV", "Attached Bath"],
        pricePerNight: 1800, originalPricePerNight: 2400, totalRooms: 12, breakfastIncluded: true,
      },
      {
        code: "deluxe-river", name: "Deluxe River View",
        description: "Larger room with a balcony facing the Ganga.",
        maxOccupancy: 3, bedType: "1 King Bed", sizeSqft: 240,
        amenities: ["AC", "TV", "Balcony", "River View"],
        pricePerNight: 3200, originalPricePerNight: 3900, totalRooms: 8, breakfastIncluded: true,
      },
      {
        code: "family-suite", name: "Family Suite",
        description: "Two connected rooms with a shared sitting area — good for four to six.",
        maxOccupancy: 6, bedType: "2 Queen Beds", sizeSqft: 420,
        amenities: ["AC", "TV", "Sitting Area", "Mini Fridge"],
        pricePerNight: 5200, totalRooms: 4, breakfastIncluded: true,
      },
    ],
    checkInTime: "12:00 PM", checkOutTime: "10:00 AM",
    houseRules: ["No alcohol or non-vegetarian food on the premises", "Quiet hours after 10 PM", "Valid government ID required at check-in"],
    cancellationPolicy: "Free cancellation up to 7 days before check-in. 50% refund within 2–6 days. No refund within 48 hours.",
    cancellationRules: STAY_RULES,
    isFeatured: true,
  },
  {
    slug: "saryu-residency-ayodhya",
    name: "Saryu Residency",
    city: "Ayodhya",
    state: "Uttar Pradesh",
    address: "Ram Path, near Hanuman Garhi",
    pincode: "224123",
    starRating: 4,
    heroImageUrl: IMG("1611892440504-42a792e24d32"),
    galleryImageUrls: [IMG("1582719508461-905c673771fd"), IMG("1631049307264-da0ec9d70304")],
    summary: "A modern four-star on Ram Path, a short walk from Hanuman Garhi and the Ram Mandir complex.",
    description:
      "Built for the new wave of Ayodhya pilgrims: lift access, spacious rooms, and a large sattvic dining hall that can seat a full tour group at once.",
    highlights: ["10 min walk to Ram Mandir", "Sattvic dining hall", "Lift access", "Group check-in desk"],
    amenities: [...BASE_AMENITIES, "Lift", "Restaurant", "Parking", "Temple Shuttle", "Wheelchair Access"],
    pureVegOnly: true,
    sattvicFoodAvailable: true,
    walkingDistanceToTemple: true,
    templeShuttleAvailable: true,
    tags: ["Newly Built", "Group Friendly"],
    nearby: [
      { name: "Ram Mandir", distanceKm: 1.1, type: "temple" },
      { name: "Hanuman Garhi", distanceKm: 0.6, type: "temple" },
      { name: "Ayodhya Dham Junction", distanceKm: 2.8, type: "station" },
    ],
    roomTypes: [
      {
        code: "deluxe", name: "Deluxe Room",
        description: "Comfortable twin or double with modern fittings.",
        maxOccupancy: 2, bedType: "2 Twin Beds", sizeSqft: 200,
        amenities: ["AC", "TV", "Tea/Coffee Maker"],
        pricePerNight: 2600, originalPricePerNight: 3200, totalRooms: 20, breakfastIncluded: true,
      },
      {
        code: "premium", name: "Premium Room",
        description: "Upper-floor room with a temple-facing window.",
        maxOccupancy: 3, bedType: "1 King Bed", sizeSqft: 280,
        amenities: ["AC", "TV", "Temple View", "Mini Fridge"],
        pricePerNight: 4100, totalRooms: 10, breakfastIncluded: true,
      },
    ],
    checkInTime: "1:00 PM", checkOutTime: "11:00 AM",
    houseRules: ["Strictly vegetarian premises", "Valid ID required for all guests"],
    cancellationPolicy: "Free cancellation up to 7 days before check-in. 50% refund within 2–6 days. No refund within 48 hours.",
    cancellationRules: STAY_RULES,
    isFeatured: true,
  },
  {
    slug: "prayag-residency",
    name: "Prayag Residency",
    city: "Prayagraj",
    state: "Uttar Pradesh",
    address: "Civil Lines, near Sangam Road",
    pincode: "211001",
    starRating: 3,
    heroImageUrl: IMG("1571003123894-1f0594d2b5d9"),
    galleryImageUrls: [IMG("1560448204-e02f11c3d0e2")],
    summary: "Practical Civil Lines base for the Sangam, with easy road access for Kumbh-season travel.",
    description:
      "Ten minutes from the Triveni Sangam by road, with secure parking and a kitchen that runs early for pre-dawn snan departures.",
    highlights: ["10 min drive to Sangam", "Early breakfast for snan", "Secure parking"],
    amenities: [...BASE_AMENITIES, "Parking", "Restaurant", "Travel Desk"],
    sattvicFoodAvailable: true,
    tags: ["Budget", "Kumbh Ready"],
    nearby: [
      { name: "Triveni Sangam", distanceKm: 6.2, type: "ghat" },
      { name: "Hanuman Mandir", distanceKm: 5.8, type: "temple" },
      { name: "Prayagraj Junction", distanceKm: 1.9, type: "station" },
    ],
    roomTypes: [
      {
        code: "standard", name: "Standard Room",
        description: "Clean, no-frills double.",
        maxOccupancy: 2, bedType: "1 Double Bed", sizeSqft: 150,
        amenities: ["AC", "TV"],
        pricePerNight: 1500, totalRooms: 16, breakfastIncluded: false,
      },
      {
        code: "deluxe", name: "Deluxe Room",
        description: "Bigger room with a seating nook.",
        maxOccupancy: 3, bedType: "1 Queen Bed", sizeSqft: 220,
        amenities: ["AC", "TV", "Seating Area"],
        pricePerNight: 2400, totalRooms: 10, breakfastIncluded: true,
      },
    ],
    checkInTime: "12:00 PM", checkOutTime: "11:00 AM",
    houseRules: ["Valid ID required at check-in"],
    cancellationPolicy: "Free cancellation up to 7 days before check-in. 50% refund within 2–6 days. No refund within 48 hours.",
    cancellationRules: STAY_RULES,
  },
  {
    slug: "kedar-view-lodge",
    name: "Kedar View Lodge",
    city: "Kedarnath",
    state: "Uttarakhand",
    address: "Base camp area, Gaurikund route",
    pincode: "246445",
    starRating: 2,
    heroImageUrl: IMG("1601918774946-25832a4be0d6"),
    galleryImageUrls: [IMG("1587061949409-02df41d5e562")],
    summary: "A hardy mountain lodge on the Gaurikund route — heated rooms, hot food, and an early start.",
    description:
      "Simple, warm and well-run, at altitude where that matters more than luxury. Rooms have heavy blankets and geysers; the kitchen opens at 4 AM for trek departures.",
    highlights: ["On the Gaurikund trek route", "Heated rooms", "4 AM kitchen", "Porter assistance"],
    amenities: ["Hot Water", "Room Heater", "Restaurant", "Medical Kit", "Porter Assistance"],
    pureVegOnly: true,
    sattvicFoodAvailable: true,
    tags: ["Trek Base", "Seasonal"],
    nearby: [
      { name: "Kedarnath Temple", distanceKm: 1.4, type: "temple" },
      { name: "Gaurikund", distanceKm: 15.5, type: "other" },
    ],
    roomTypes: [
      {
        code: "twin", name: "Twin Sharing Room",
        description: "Two beds, heavy blankets, hot water on request.",
        maxOccupancy: 2, bedType: "2 Single Beds", sizeSqft: 120,
        amenities: ["Room Heater", "Hot Water"],
        pricePerNight: 2200, totalRooms: 14, breakfastIncluded: true,
      },
      {
        code: "dorm", name: "Dormitory Bed",
        description: "Bed in a shared six-person dorm — the budget option.",
        maxOccupancy: 1, bedType: "1 Single Bed", sizeSqft: 40,
        amenities: ["Shared Bath", "Lockers"],
        pricePerNight: 800, totalRooms: 24, breakfastIncluded: false,
      },
    ],
    checkInTime: "11:00 AM", checkOutTime: "9:00 AM",
    houseRules: ["No smoking or alcohol", "Lights out by 9 PM", "Carry your own medication"],
    cancellationPolicy: "Free cancellation up to 7 days before check-in. 50% refund within 2–6 days. No refund within 48 hours. Weather closures are refunded in full.",
    cancellationRules: STAY_RULES,
  },
  {
    slug: "haridwar-ganga-niwas",
    name: "Ganga Niwas",
    city: "Haridwar",
    state: "Uttarakhand",
    address: "Upper Road, near Har Ki Pauri",
    pincode: "249401",
    starRating: 3,
    heroImageUrl: IMG("1596436889106-be35e843f974"),
    galleryImageUrls: [IMG("1611892440504-42a792e24d32")],
    summary: "Five minutes on foot from Har Ki Pauri, with a terrace that catches the evening aarti.",
    description:
      "A family-run property that has hosted pilgrims for three decades. Modest rooms, generous thalis, and a terrace that fills up before the evening aarti.",
    highlights: ["5 min walk to Har Ki Pauri", "Aarti-view terrace", "Family run", "Unlimited thali"],
    amenities: [...BASE_AMENITIES, "Terrace", "Restaurant", "Locker Facility"],
    pureVegOnly: true,
    sattvicFoodAvailable: true,
    walkingDistanceToTemple: true,
    tags: ["Heritage", "Family Run"],
    nearby: [
      { name: "Har Ki Pauri", distanceKm: 0.4, type: "ghat" },
      { name: "Mansa Devi Temple", distanceKm: 1.7, type: "temple" },
      { name: "Haridwar Junction", distanceKm: 1.2, type: "station" },
    ],
    roomTypes: [
      {
        code: "standard", name: "Standard Room",
        description: "Simple double with attached bath.",
        maxOccupancy: 2, bedType: "1 Double Bed", sizeSqft: 150,
        amenities: ["AC", "TV"],
        pricePerNight: 1600, totalRooms: 18, breakfastIncluded: true,
      },
      {
        code: "terrace-view", name: "Terrace View Room",
        description: "Top-floor room opening onto the shared aarti terrace.",
        maxOccupancy: 4, bedType: "1 Queen + 1 Single", sizeSqft: 260,
        amenities: ["AC", "TV", "Terrace Access"],
        pricePerNight: 2900, totalRooms: 6, breakfastIncluded: true,
      },
    ],
    checkInTime: "12:00 PM", checkOutTime: "10:00 AM",
    houseRules: ["Strictly vegetarian premises", "No loud music"],
    cancellationPolicy: "Free cancellation up to 7 days before check-in. 50% refund within 2–6 days. No refund within 48 hours.",
    cancellationRules: STAY_RULES,
    isFeatured: true,
  },
];

export default hotelsSeed;
