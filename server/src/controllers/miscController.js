import asyncHandler from "../utils/asyncHandler.js";
import { ok } from "../utils/ApiResponse.js";

import ContactMessage from "../models/ContactMessage.js";
import NewsletterSubscription from "../models/NewsletterSubscription.js";

export const submitContact = asyncHandler(async (req, res) => {
  const doc = await ContactMessage.create({
    ...req.body,
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });
  res.status(201).json(ok({ id: doc._id }, "Thanks — we'll be in touch shortly"));
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await NewsletterSubscription.updateOne(
    { email },
    { $setOnInsert: { email }, $unset: { unsubscribedAt: 1 } },
    { upsert: true }
  );
  res.json(ok(null, "You're on the list"));
});
