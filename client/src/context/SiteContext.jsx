import { createContext, useContext, useEffect, useState } from "react";

import { siteApi } from "../services/resourceService";
import fallbackSite from "../config/site";
import fallbackHero from "../data/hero";
import fallbackFooter from "../data/footer";

/**
 * SiteContext — the single source of site-wide content for the whole app.
 *
 * On boot it fetches the `SiteContent` singleton from the backend. Until that
 * resolves (and if it ever fails), it serves a fallback assembled from the
 * legacy static files so the UI always has something to render — no blank
 * flash, no crash when the API is briefly unreachable.
 *
 * Every layout/marketing component reads from `useSite()` instead of importing
 * config/data files directly. To change site content, an admin edits the DB —
 * never the code.
 */

const SiteContext = createContext(null);

/** Shape the fallback to match the API's SiteContent document. */
function buildFallback() {
  return {
    brand: {
      name: fallbackSite.name,
      tagline: fallbackSite.tagline,
      description: fallbackSite.description,
      logoUrl: "",
      faviconUrl: "",
    },
    hero: {
      backgroundUrl: fallbackHero.background,
      eyebrow: fallbackHero.eyebrow,
      headlineLead: fallbackHero.headline?.lead,
      headlineAccent: fallbackHero.headline?.accent,
      subtitle: fallbackHero.subtitle,
      primaryCta: fallbackHero.primaryCta,
      secondaryCta: fallbackHero.secondaryCta,
      searchDestinations: fallbackHero.search?.destinations || [],
      searchDurations: fallbackHero.search?.durations || [],
    },
    stats: fallbackHero.stats || [],
    contact: fallbackSite.contact,
    socials: fallbackSite.socials,
    footer: fallbackFooter,
    legal: fallbackSite.legal,
    booking: { taxPercent: 5, advancePercent: 25, currency: "INR", requireEmailVerification: true, requirePhoneVerification: false },
    policies: {},
  };
}

export function SiteProvider({ children }) {
  const [content, setContent] = useState(buildFallback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    siteApi
      .getContent()
      .then((data) => {
        // Merge over the fallback so any field the DB doesn't set still resolves.
        if (data && !cancelled) setContent((prev) => mergeContent(prev, data));
      })
      .catch(() => {
        /* keep fallback — site still renders */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SiteContext.Provider value={{ content, loading }}>
      {children}
    </SiteContext.Provider>
  );
}

/** Shallow-per-section merge: DB values win, fallback fills the gaps. */
function mergeContent(base, incoming) {
  const out = { ...base };
  for (const key of Object.keys(incoming)) {
    const v = incoming[key];
    if (v && typeof v === "object" && !Array.isArray(v)) {
      out[key] = { ...(base[key] || {}), ...v };
    } else if (v !== undefined && v !== null && v !== "") {
      out[key] = v;
    }
  }
  return out;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside <SiteProvider>");
  return ctx.content;
}

export function useSiteLoading() {
  const ctx = useContext(SiteContext);
  return ctx?.loading ?? false;
}
