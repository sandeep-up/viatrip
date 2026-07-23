import Joi from "joi";

export const contactSchema = Joi.object({
  name: Joi.string().min(2).max(80).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().allow("").optional(),
  message: Joi.string().min(5).max(3000).required(),
});

export const newsletterSchema = Joi.object({
  email: Joi.string().email().required(),
});
