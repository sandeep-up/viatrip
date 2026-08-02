import asyncHandler from "../utils/asyncHandler.js";
import { ok } from "../utils/ApiResponse.js";
import SiteContent from "../models/SiteContent.js";
import env from "../config/env.js";
import { cacheWrap, cacheDel, cacheKeys } from "../services/cacheService.js";

/**
 * Public: the singleton site content. Fetched by every client at boot.
 *
 * THE BEST CACHE CASE IN THE WHOLE APPLICATION.
 *
 * This document is read on every single page load by every visitor, and
 * written perhaps once a week when a manager edits something. That read-to-
 * write ratio — thousands to one — is exactly what a cache is for.
 *
 * The TTL is long (an hour) because staleness is bounded by explicit
 * invalidation below: the moment a manager saves, the key is deleted. The TTL
 * is only a safety net for the case where an invalidation is missed — the
 * entry expires on its own rather than serving stale content forever.
 */
export const getSiteContent = asyncHandler(async (_req, res) => {
  const doc = await cacheWrap(
    cacheKeys.siteContent(),
    env.redis.siteContentTtl,
    async () => {
      const fresh = await SiteContent.getSingleton();
      // .toObject() because a Mongoose document does not survive JSON
      // round-tripping through Redis with its methods intact — and the client
      // only needs the plain data.
      return fresh.toObject();
    }
  );

  res.json(ok(doc));
});

/**
 * Manager: update the singleton. Accepts a partial body — top-level keys are
 * merged, so a form can PUT just the section it edited.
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

  /**
   * Invalidate AFTER the write succeeds, never before.
   *
   * Deleting first opens a window where a concurrent read repopulates the
   * cache from the OLD database row, and the cache is then stale until the TTL
   * expires — the classic cache-aside race. Writing first means any read that
   * repopulates afterwards sees the new value.
   */
  await cacheDel(cacheKeys.siteContent());

  res.json(ok(doc, "Site content updated"));
});
