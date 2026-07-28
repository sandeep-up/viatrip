import Joi from "joi";

const objectId = Joi.string().hex().length(24);

export const createBookingSchema = Joi.object({
  packageId: objectId.required(),
  // A departure slot is preferred; travelDate remains for legacy free-date
  // packages that have no slots configured yet.
  slotId: objectId.optional(),
  travelDate: Joi.date().iso().greater("now").when("slotId", {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required(),
  }),
  passengers: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().min(2).max(80).required(),
        age: Joi.number().integer().min(0).max(120).required(),
        gender: Joi.string().valid("male", "female", "other").required(),
      })
    )
    .min(1)
    .max(20)
    .required(),
  contact: Joi.object({
    name: Joi.string().min(2).max(80).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).required(),
  }).required(),
  emergencyContact: Joi.object({
    name: Joi.string().max(80).allow("").optional(),
    phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).allow("").optional(),
    relation: Joi.string().max(40).allow("").optional(),
  }).optional(),
  pickupPointId: objectId.allow(null, "").optional(),
  roomPreference: Joi.string().max(60).allow("").optional(),
  mealPreference: Joi.string().max(60).allow("").optional(),
  couponCode: Joi.string().max(24).allow("").optional(),
  notes: Joi.string().max(1000).allow("").optional(),
});

export const createHotelBookingSchema = Joi.object({
  hotelId: objectId.required(),
  roomCode: Joi.string().max(60).required(),
  // `greater("now")` would reject a same-day check-in once the clock passes
  // midnight in the client's timezone, so the past-date guard lives in the
  // controller where it can compare against the start of today.
  checkIn: Joi.date().iso().required(),
  checkOut: Joi.date().iso().greater(Joi.ref("checkIn")).required(),
  rooms: Joi.number().integer().min(1).max(10).default(1),
  guests: Joi.number().integer().min(1).max(40).default(1),
  contact: Joi.object({
    name: Joi.string().min(2).max(80).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).required(),
  }).required(),
  emergencyContact: Joi.object({
    name: Joi.string().max(80).allow("").optional(),
    phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).allow("").optional(),
    relation: Joi.string().max(40).allow("").optional(),
  }).optional(),
  couponCode: Joi.string().max(24).allow("").optional(),
  notes: Joi.string().max(1000).allow("").optional(),
});

export const verifyPaymentSchema = Joi.object({
  bookingId: objectId.required(),
  razorpay_order_id: Joi.string().required(),
  razorpay_payment_id: Joi.string().required(),
  razorpay_signature: Joi.string().required(),
});

// --- Reviews ---
// Exactly one target: `xor` rejects both-or-neither, which the controller would
// otherwise have to disentangle.
export const reviewSubmitSchema = Joi.object({
  packageId: objectId,
  hotelId: objectId,
  rating: Joi.number().integer().min(1).max(5).required(),
  title: Joi.string().min(3).max(120).required(),
  body: Joi.string().min(10).max(2000).required(),
  city: Joi.string().max(60).allow("").optional(),
  images: Joi.array().items(Joi.string().uri()).max(5).optional(),
}).xor("packageId", "hotelId");

// --- Pickup points ---
export const pickupPointSchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  city: Joi.string().min(2).max(80).required(),
  address: Joi.string().max(300).allow("").optional(),
  landmark: Joi.string().max(160).allow("").optional(),
  reportingTime: Joi.string().max(40).allow("").optional(),
  mapUrl: Joi.string().uri().max(500).allow("").optional(),
  lat: Joi.number().min(-90).max(90).allow(null).optional(),
  lng: Joi.number().min(-180).max(180).allow(null).optional(),
  isActive: Joi.boolean().optional(),
});

// PATCH sends only the changed fields (e.g. just `isActive`), so nothing is
// required — but at least one key must be present.
export const pickupPointUpdateSchema = pickupPointSchema
  .fork(["name", "city"], (s) => s.optional())
  .min(1);

// --- Slots (departures) ---
export const slotCreateSchema = Joi.object({
  package: objectId.required(),
  date: Joi.date().iso().greater("now").required(),
  capacity: Joi.number().integer().min(1).max(1000).required(),
  priceOverride: Joi.number().min(0).allow(null).optional(),
  pickupPoints: Joi.array().items(objectId).optional(),
  status: Joi.string().valid("open", "closed").optional(),
  notes: Joi.string().max(500).allow("").optional(),
});

export const slotUpdateSchema = Joi.object({
  date: Joi.date().iso().optional(),
  capacity: Joi.number().integer().min(1).max(1000).optional(),
  priceOverride: Joi.number().min(0).allow(null).optional(),
  pickupPoints: Joi.array().items(objectId).optional(),
  status: Joi.string().valid("open", "closed").optional(),
  notes: Joi.string().max(500).allow("").optional(),
}).min(1);

// --- Coupons ---
export const couponValidateSchema = Joi.object({
  code: Joi.string().min(3).max(24).required(),
  packageId: objectId.required(),
  subtotal: Joi.number().min(0).required(),
});

export const couponCreateSchema = Joi.object({
  code: Joi.string().min(3).max(24).required(),
  description: Joi.string().max(200).allow("").optional(),
  type: Joi.string().valid("percent", "fixed").required(),
  value: Joi.number().min(0).required(),
  maxDiscount: Joi.number().min(0).allow(null).optional(),
  minAmount: Joi.number().min(0).optional(),
  validFrom: Joi.date().iso().allow(null).optional(),
  validTo: Joi.date().iso().allow(null).optional(),
  usageLimit: Joi.number().integer().min(0).allow(null).optional(),
  perUserLimit: Joi.number().integer().min(0).allow(null).optional(),
  packages: Joi.array().items(objectId).optional(),
  isActive: Joi.boolean().optional(),
});

export const couponUpdateSchema = couponCreateSchema.fork(
  ["code", "type", "value"],
  (s) => s.optional()
).min(1);
