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

function normalizeHotel(h) {
  if (!h) return h;
  return { ...h, id: h._id, image: h.heroImageUrl || h.image };
}

export const hotelsApi = {
  list: (params = {}) =>
    api.get("/hotels", { params }).then(unwrap).then((res) => ({
      ...res,
      items: (res?.items || []).map(normalizeHotel),
    })),
  cities: ()     => api.get("/hotels/cities").then(unwrap),
  bySlug: (slug) => api.get(`/hotels/${slug}`).then(unwrap).then(normalizeHotel),
  // Live per-night availability + pricing for a date range.
  availability: (slug, params) =>
    api.get(`/hotels/${slug}/availability`, { params }).then(unwrap),
};

export const bookingsApi = {
  create:      (payload)        => api.post("/bookings", payload).then(unwrap),
  createHotel: (payload)        => api.post("/bookings/hotel", payload).then(unwrap),
  verify:      (payload)        => api.post("/bookings/verify", payload).then(unwrap),
  mine:        ()               => api.get("/bookings/mine").then(unwrap),
  detail:      (id)             => api.get(`/bookings/mine/${id}`).then(unwrap),
  voucher:     (id)             => api.get(`/bookings/mine/${id}/voucher`).then(unwrap),
  // Preview the refund before committing to a cancellation.
  cancellationQuote: (id)       => api.get(`/bookings/mine/${id}/cancellation-quote`).then(unwrap),
  cancel:      (id, reason)     => api.post(`/bookings/mine/${id}/cancel`, { reason }).then(unwrap),
};

/** A customer's own refunds. */
export const refundsApi = {
  mine: () => api.get("/refunds/mine").then(unwrap),
};

/** Departures (bookable slots) for a package — by id or slug. */
export const slotsApi = {
  forPackage: (packageIdOrSlug) => api.get(`/slots/package/${packageIdOrSlug}`).then(unwrap),
  get:        (id)              => api.get(`/slots/${id}`).then(unwrap),
};

/** Active pickup / boarding points. */
export const pickupPointsApi = {
  list: (city) => api.get("/pickup-points", { params: city ? { city } : {} }).then(unwrap),
};

/** Coupon validation (returns { code, description, discount } or throws). */
export const couponsApi = {
  validate: ({ code, packageId, subtotal }) =>
    api.post("/coupons/validate", { code, packageId, subtotal }).then(unwrap),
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
  forHotel:      (slug) => api.get(`/reviews/hotel/${slug}`).then(unwrap),
  submit:        (payload) => api.post("/reviews", payload).then(unwrap),
  mine:          ()     => api.get("/reviews/mine").then(unwrap),
  // Completed bookings (tours and stays) this user hasn't reviewed yet.
  reviewable:    ()     => api.get("/reviews/reviewable").then(unwrap),
};

/** The signed-in user's own profile. */
export const usersApi = {
  me:       ()        => api.get("/users/me").then(unwrap),
  updateMe: (payload) => api.patch("/users/me", payload).then(unwrap),
};

/** In-app notifications for the header bell. */
export const notificationsApi = {
  list:        ()   => api.get("/notifications").then(unwrap),
  unreadCount: ()   => api.get("/notifications/unread-count").then(unwrap),
  markRead:    (id) => api.patch(`/notifications/${id}/read`).then(unwrap),
  markAllRead: ()   => api.post("/notifications/read-all").then(unwrap),
};
