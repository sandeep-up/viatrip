import asyncHandler from "../utils/asyncHandler.js";
import { ok } from "../utils/ApiResponse.js";
import SiteContent from "../models/SiteContent.js";

/**
 * Public: return the singleton site content. Fetched by the client at boot.
 */
export const getSiteContent = asyncHandler(async (_req, res) => {
  const doc = await SiteContent.getSingleton();
  res.json(ok(doc));
});

/**
 * Admin: update the singleton. Accepts a partial or full body — top-level
 * keys are merged, so an admin form can PUT just the section it edited.
 */
export const updateSiteContent = asyncHandler(async (req, res) => {
  // Never allow the caller to change the singleton key.
  const patch = { ...req.body };
  delete patch.key;
  delete patch._id;

  const doc = await SiteContent.findOneAndUpdate(
    { key: "singleton" },
    { $set: patch },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json(ok(doc, "Site content updated"));
});
