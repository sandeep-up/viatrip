import api from "./api.js";

const unwrap = (res) => res.data?.data;

/**
 * Normalizers — map the backend's field names onto the shape the card/detail
 * components already expect, so those components stay source-agnostic.
 *   heroImageUrl → image · startingFromPrice → startingFrom · typicalDuration → duration
 */
function normalizeDestination(d) {
  if (!d) return d;
  return {
    ...d,
    id: d._id,
    image: d.heroImageUrl || d.image,
    startingFrom: d.startingFromPrice ?? d.startingFrom,
    duration: d.typicalDuration ?? d.duration,
  };
}

function normalizePackage(p) {
  if (!p) return p;
  return {
    ...p,
    id: p._id,
    image: p.heroImageUrl || p.image,
    // destinationSlugs kept for components that filter by slug
    destinationSlugs:
      p.destinationSlugs ||
      (Array.isArray(p.destinations)
        ? p.destinations.map((d) => (typeof d === "object" ? d.slug : d)).filter(Boolean)
        : []),
  };
}

export const destinationsApi = {
  list:  ()     => api.get("/destinations").then(unwrap).then((arr) => (arr || []).map(normalizeDestination)),
  bySlug:(slug) => api.get(`/destinations/${slug}`).then(unwrap).then((d) => {
    const nd = normalizeDestination(d);
    if (nd?.relatedPackages) nd.relatedPackages = nd.relatedPackages.map(normalizePackage);
    return nd;
  }),
};

export const packagesApi = {
  list:  (params = {}) =>
    api.get("/packages", { params }).then(unwrap).then((res) => ({
      ...res,
      items: (res?.items || []).map(normalizePackage),
    })),
  bySlug:(slug) => api.get(`/packages/${slug}`).then(unwrap).then(normalizePackage),
};

export const bookingsApi = {
  create:      (payload)        => api.post("/bookings", payload).then(unwrap),
  verify:      (payload)        => api.post("/bookings/verify", payload).then(unwrap),
  mine:        ()               => api.get("/bookings/mine").then(unwrap),
  detail:      (id)             => api.get(`/bookings/mine/${id}`).then(unwrap),
  cancel:      (id)             => api.post(`/bookings/mine/${id}/cancel`).then(unwrap),
};

export const miscApi = {
  submitContact:      (payload) => api.post("/contact", payload).then(unwrap),
  subscribeNewsletter:(email)   => api.post("/newsletter", { email }).then(unwrap),
};

export const siteApi = {
  getContent: () => api.get("/site-content").then(unwrap),
};

export const galleryApi = {
  list: (album) => api.get("/gallery", { params: album ? { album } : {} }).then(unwrap),
};

export const faqApi = {
  list: () => api.get("/faqs").then(unwrap),
};

export const reviewsApi = {
  featured:      ()     => api.get("/reviews/featured").then(unwrap),
  forPackage:    (slug) => api.get(`/reviews/package/${slug}`).then(unwrap),
  submit:        (payload) => api.post("/reviews", payload).then(unwrap),
  mine:          ()     => api.get("/reviews/mine").then(unwrap),
  reviewable:    ()     => api.get("/reviews/reviewable").then(unwrap),
};
