import Joi from "joi";

export const applyGuideSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).required(),
  phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).required(),
  aadhaarNumber: Joi.string().pattern(/^[0-9]{12}$/).required().messages({
    "string.pattern.base": "Aadhaar must be 12 digits",
  }),
  aadhaarImageUrl: Joi.string().uri({ allowRelative: true }).allow("").optional(),
  photoUrl: Joi.string().uri({ allowRelative: true }).allow("").optional(),
  city: Joi.string().min(2).max(80).required(),
  address: Joi.string().max(300).allow("").optional(),
  experienceYears: Joi.number().integer().min(0).max(60).default(0),
  languages: Joi.array().items(Joi.string().max(40)).max(15).default([]),
  bio: Joi.string().max(1000).allow("").optional(),
});

export const reviewApplicationSchema = Joi.object({
  action: Joi.string().valid("approve", "reject").required(),
  reason: Joi.string().max(500).allow("").optional(),
});

export const assignGuideSchema = Joi.object({
  guideId: Joi.string().hex().length(24).allow(null).required(),
});
