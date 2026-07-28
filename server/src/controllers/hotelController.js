import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { ok } from "../utils/ApiResponse.js";

import Hotel from "../models/Hotel.js";
import { availableRooms, nightCount } from "../services/roomAvailabilityService.js";

/**
 * Public search.
 *
 * Filters (all optional):
 *   ?city=Varanasi        ?q=free text
 *   ?checkIn&checkOut     → only hotels with a room free for the whole range
 *   ?guests=2             → room must sleep this many
 *   ?minPrice&maxPrice    ?stars=3,4,5
 *   ?amenities=WiFi,Parking
 *   ?pureVeg=true  ?walkToTemple=true
 *   ?sort=price_asc|price_desc|rating|featured
 */
export const list = asyncHandler(async (req, res) => {
  const {
    city, q, checkIn, checkOut, guests,
    minPrice, maxPrice, stars, amenities,
    pureVeg, walkToTemple, featured,
    sort = "featured", limit = 24, page = 1,
  } = req.query;

  const filter = { isActive: true };

  // Case-insensitive exact city match — the city chips and the free-text box
  // both land here, and "varanasi" must match "Varanasi".
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, "i");
  if (q) filter.$text = { $search: q };

  if (stars) {
    const wanted = String(stars).split(",").map(Number).filter(Boolean);
    if (wanted.length) filter.starRating = { $in: wanted };
  }
  if (minPrice || maxPrice) {
    filter.startingPrice = {};
    if (minPrice) filter.startingPrice.$gte = Number(minPrice);
    if (maxPrice) filter.startingPrice.$lte = Number(maxPrice);
  }
  if (amenities) {
    filter.amenities = { $all: String(amenities).split(",").map((a) => a.trim()).filter(Boolean) };
  }
  if (pureVeg === "true") filter.pureVegOnly = true;
  if (walkToTemple === "true") filter.walkingDistanceToTemple = true;
  if (featured === "true") filter.isFeatured = true;

  const sorts = {
    price_asc:  { startingPrice: 1 },
    price_desc: { startingPrice: -1 },
    rating:     { rating: -1, reviewCount: -1 },
    featured:   { isFeatured: -1, rating: -1, bookingCount: -1 },
  };

  const perPage = Math.min(Number(limit) || 24, 50);
  const skip = (Math.max(Number(page), 1) - 1) * perPage;

  const [items, total] = await Promise.all([
    Hotel.find(filter)
      .select(
        "slug name city state starRating heroImageUrl summary amenities tags startingPrice rating reviewCount isFeatured pureVegOnly walkingDistanceToTemple nearby roomTypes"
      )
      .sort(sorts[sort] || sorts.featured)
      .skip(skip)
      .limit(perPage)
      .lean(),
    Hotel.countDocuments(filter),
  ]);

  // Date-aware filtering happens after the DB query: availability lives in a
  // separate per-night collection, so it can't be expressed as a filter above.
  let results = items;
  if (checkIn && checkOut) {
    const guestCount = Number(guests) || 1;
    const withAvailability = await Promise.all(
      items.map(async (h) => {
        const fits = (h.roomTypes || []).filter(
          (r) => r.isActive !== false && r.maxOccupancy >= guestCount
        );
        for (const room of fits) {
          const free = await availableRooms({
            hotelId: h._id,
            roomCode: room.code,
            totalRooms: room.totalRooms,
            checkIn,
            checkOut,
          });
          if (free > 0) return h;
        }
        return null;
      })
    );
    results = withAvailability.filter(Boolean);
  }

  // roomTypes was only needed for the availability pass — don't ship the whole
  // rate card to a listing page.
  results = results.map(({ roomTypes, ...rest }) => rest);

  res.json(ok({ items: results, total, page: Number(page), perPage }));
});

/** Distinct cities that actually have live hotels — powers the city picker. */
export const cities = asyncHandler(async (_req, res) => {
  const rows = await Hotel.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: { $toLower: "$city" },
        city: { $first: "$city" },
        state: { $first: "$state" },
        count: { $sum: 1 },
        fromPrice: { $min: "$startingPrice" },
        image: { $first: "$heroImageUrl" },
      },
    },
    { $sort: { count: -1 } },
    { $project: { _id: 0 } },
  ]);
  res.json(ok(rows));
});

export const getBySlug = asyncHandler(async (req, res) => {
  const doc = await Hotel.findOne({ slug: req.params.slug, isActive: true })
    .populate("destination", "slug name state")
    .lean();
  if (!doc) throw ApiError.notFound("Hotel not found");

  doc.roomTypes = (doc.roomTypes || []).filter((r) => r.isActive !== false);
  res.json(ok(doc));
});

/**
 * Live availability + pricing for one hotel across a date range. Called when
 * the customer picks dates on the detail page, before checkout.
 */
export const availability = asyncHandler(async (req, res) => {
  const { checkIn, checkOut, guests = 1, rooms = 1 } = req.query;
  if (!checkIn || !checkOut) throw ApiError.badRequest("checkIn and checkOut are required.");

  const hotel = await Hotel.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!hotel) throw ApiError.notFound("Hotel not found");

  const nights = nightCount(checkIn, checkOut);
  if (nights < 1) throw ApiError.badRequest("Check-out must be after check-in.");

  const wantRooms = Math.max(1, Number(rooms));
  const wantGuests = Math.max(1, Number(guests));

  const roomTypes = await Promise.all(
    (hotel.roomTypes || [])
      .filter((r) => r.isActive !== false)
      .map(async (r) => {
        const free = await availableRooms({
          hotelId: hotel._id,
          roomCode: r.code,
          totalRooms: r.totalRooms,
          checkIn,
          checkOut,
        });
        const subtotal = r.pricePerNight * nights * wantRooms;
        return {
          code: r.code,
          name: r.name,
          description: r.description,
          imageUrl: r.imageUrl,
          bedType: r.bedType,
          sizeSqft: r.sizeSqft,
          amenities: r.amenities,
          maxOccupancy: r.maxOccupancy,
          breakfastIncluded: r.breakfastIncluded,
          pricePerNight: r.pricePerNight,
          originalPricePerNight: r.originalPricePerNight,
          roomsAvailable: free,
          // Both conditions must hold for the room to be selectable.
          fitsGuests: r.maxOccupancy * wantRooms >= wantGuests,
          bookable: free >= wantRooms && r.maxOccupancy * wantRooms >= wantGuests,
          subtotal,
        };
      })
  );

  res.json(
    ok({
      hotel: { _id: hotel._id, slug: hotel.slug, name: hotel.name, city: hotel.city },
      checkIn, checkOut, nights, rooms: wantRooms, guests: wantGuests,
      roomTypes,
    })
  );
});

// --- Manager (website content) ---
export const create = asyncHandler(async (req, res) => {
  const doc = await Hotel.create(req.body);
  res.status(201).json(ok(doc, "Hotel created"));
});

export const listAllAdmin = asyncHandler(async (_req, res) => {
  const items = await Hotel.find().sort({ city: 1, name: 1 }).lean();
  res.json(ok(items));
});

export const update = asyncHandler(async (req, res) => {
  const doc = await Hotel.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw ApiError.notFound();
  res.json(ok(doc, "Hotel updated"));
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Hotel.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!doc) throw ApiError.notFound();
  res.json(ok(null, "Hotel archived"));
});

/** Escape user input before it becomes part of a RegExp. */
function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
