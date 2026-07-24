import Joi from "joi";

const url = Joi.string().uri({ allowRelative: true }).allow("");

export const applyGuideSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).required(),
  dob: Joi.date().iso().less("now").optional(),
  gender: Joi.string().valid("male", "female", "other", "").optional(),
  phone: Joi.string().pattern(/^\+?[0-9]{8,15}$/).required(),
  email: Joi.string().email().allow("").optional(),
  address: Joi.string().max(300).allow("").optional(),

  aadhaarNumber: Joi.string().pattern(/^[0-9]{12}$/).required().messages({
    "string.pattern.base": "Aadhaar must be 12 digits",
  }),
  aadhaarFrontUrl: url.optional(),
  aadhaarBackUrl: url.optional(),
  selfieUrl: url.optional(),
  photoUrl: url.optional(),
  aadhaarImageUrl: url.optional(), // legacy

  city: Joi.string().min(2).max(80).required(),
  areasCovered: Joi.array().items(Joi.string().max(80)).max(30).default([]),
  experienceYears: Joi.number().integer().min(0).max(60).default(0),
  languages: Joi.array().items(Joi.string().max(40)).max(15).default([]),
  bio: Joi.string().max(1000).allow("").optional(),
  vehicleDetails: Joi.string().max(200).allow("").optional(),

  govtGuideCertUrl: url.optional(),
  tourismCertUrl: url.optional(),
  otherCertUrls: Joi.array().items(url).max(10).default([]),

  emergencyContact: Joi.object({
    name: Joi.string().max(100).allow("").optional(),
    phone: Joi.string().allow("").optional(),
    relation: Joi.string().max(50).allow("").optional(),
  }).optional(),
});

export const reviewApplicationSchema = Joi.object({
  action: Joi.string().valid("approve", "reject", "suspend", "unsuspend", "request_info").required(),
  reason: Joi.string().max(500).allow("").optional(),
});

export const assignGuideSchema = Joi.object({
  guideId: Joi.string().hex().length(24).allow(null).required(),
});
