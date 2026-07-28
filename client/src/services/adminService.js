import api from "./api.js";

const unwrap = (res) => res.data?.data;

export const adminApi = {
  // Dashboard
  stats:          () => api.get("/admin/stats").then(unwrap),

  // Users
  listUsers:      () => api.get("/users").then(unwrap),
  setUserStatus:  (id, status) => api.patch(`/users/${id}/status`, { status }).then(unwrap),

  // Bookings
  listBookings:    () => api.get("/bookings").then(unwrap),
  setBookingStatus:(id, status) => api.patch(`/bookings/${id}/status`, { status }).then(unwrap),

  // Hotels (website manager)
  listHotelsAdmin: ()        => api.get("/hotels/admin/all").then(unwrap),
  createHotel:     (payload) => api.post("/hotels", payload).then(unwrap),
  updateHotel:     (id, p)   => api.put(`/hotels/${id}`, p).then(unwrap),
  archiveHotel:    (id)      => api.delete(`/hotels/${id}`).then(unwrap),

  // Refunds (business/admin)
  listRefunds:   (status) => api.get("/refunds", { params: status ? { status } : {} }).then(unwrap),
  approveRefund: (id)     => api.post(`/refunds/${id}/approve`).then(unwrap),
  retryRefund:   (id)     => api.post(`/refunds/${id}/retry`).then(unwrap),
  rejectRefund:  (id, reason) => api.post(`/refunds/${id}/reject`, { reason }).then(unwrap),
  listAuditLogs: (params = {}) => api.get("/refunds/audit", { params }).then(unwrap),

  // Contact inbox
  listContacts:   () => api.get("/admin/contacts").then(unwrap),
  markContact:    (id) => api.patch(`/admin/contacts/${id}/handled`).then(unwrap),

  // Site content (singleton)
  getSiteContent:    () => api.get("/site-content").then(unwrap),
  updateSiteContent: (payload) => api.put("/site-content", payload).then(unwrap),

  // Gallery
  listGallery:    () => api.get("/gallery/all").then(unwrap),
  createGallery:  (payload) => api.post("/gallery", payload).then(unwrap),
  updateGallery:  (id, payload) => api.patch(`/gallery/${id}`, payload).then(unwrap),
  deleteGallery:  (id) => api.delete(`/gallery/${id}`).then(unwrap),

  // FAQ
  listFaqs:       () => api.get("/faqs/all").then(unwrap),
  createFaq:      (payload) => api.post("/faqs", payload).then(unwrap),
  updateFaq:      (id, payload) => api.patch(`/faqs/${id}`, payload).then(unwrap),
  deleteFaq:      (id) => api.delete(`/faqs/${id}`).then(unwrap),

  // Reviews moderation
  listReviews:    (status) => api.get("/reviews", { params: status ? { status } : {} }).then(unwrap),
  moderateReview: (id, payload) => api.patch(`/reviews/${id}`, payload).then(unwrap),
  deleteReview:   (id) => api.delete(`/reviews/${id}`).then(unwrap),

  // Guides — applications (admin) + directory + assignment
  listGuideApplications: (status) => api.get("/guides/applications", { params: status ? { status } : {} }).then(unwrap),
  reviewGuideApplication:(id, action, reason) => api.patch(`/guides/applications/${id}`, { action, reason }).then(unwrap),
  listGuides:            () => api.get("/guides").then(unwrap),
  assignGuide:           (bookingId, guideId) => api.patch(`/bookings/${bookingId}/assign-guide`, { guideId }).then(unwrap),

  // Destinations CRUD
  createDestination: (payload)     => api.post("/destinations", payload).then(unwrap),
  updateDestination: (id, payload) => api.patch(`/destinations/${id}`, payload).then(unwrap),
  archiveDestination:(id)          => api.delete(`/destinations/${id}`).then(unwrap),

  // Packages CRUD
  listPackages:   ()            => api.get("/packages", { params: { limit: 50 } }).then(unwrap),
  createPackage:  (payload)     => api.post("/packages", payload).then(unwrap),
  updatePackage:  (id, payload) => api.patch(`/packages/${id}`, payload).then(unwrap),
  archivePackage: (id)          => api.delete(`/packages/${id}`).then(unwrap),

  // Pickup points CRUD (Website Manager)
  listPickupPoints:  ()            => api.get("/pickup-points", { params: { all: true } }).then(unwrap),
  createPickupPoint: (payload)     => api.post("/pickup-points", payload).then(unwrap),
  updatePickupPoint: (id, payload) => api.patch(`/pickup-points/${id}`, payload).then(unwrap),
  deletePickupPoint: (id)          => api.delete(`/pickup-points/${id}`).then(unwrap),

  // Departures / slots CRUD (Website Manager)
  listSlots:   (packageId)     => api.get(`/slots/package/${packageId}/all`).then(unwrap),
  createSlot:  (payload)       => api.post("/slots", payload).then(unwrap),
  updateSlot:  (id, payload)   => api.patch(`/slots/${id}`, payload).then(unwrap),
  deleteSlot:  (id)            => api.delete(`/slots/${id}`).then(unwrap),

  // Coupons CRUD (Website Manager)
  listCoupons:  ()            => api.get("/coupons").then(unwrap),
  createCoupon: (payload)     => api.post("/coupons", payload).then(unwrap),
  updateCoupon: (id, payload) => api.patch(`/coupons/${id}`, payload).then(unwrap),
  deleteCoupon: (id)          => api.delete(`/coupons/${id}`).then(unwrap),

  // Uploads
  uploadImage:    (file) => {
    const fd = new FormData();
    fd.append("image", file);
    return api
      .post("/uploads/image", fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then(unwrap);
  },
};
