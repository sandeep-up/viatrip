import Joi from "joi";

export const createBookingSchema = Joi.object({
  packageId: Joi.string().hex().length(24).required(),
  travelDate: Joi.date().iso().greater("now").required(),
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
  notes: Joi.string().max(1000).allow("").optional(),
});

export const verifyPaymentSchema = Joi.object({
  bookingId: Joi.string().hex().length(24).required(),
  razorpay_order_id: Joi.string().required(),
  razorpay_payment_id: Joi.string().required(),
  razorpay_signature: Joi.string().required(),
});
