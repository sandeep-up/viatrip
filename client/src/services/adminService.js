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
  createPackage:  (payload)     => api.post("/packages", payload).then(unwrap),
  updatePackage:  (id, payload) => api.patch(`/packages/${id}`, payload).then(unwrap),
  archivePackage: (id)          => api.delete(`/packages/${id}`).then(unwrap),

  // Uploads
  uploadImage:    (file) => {
    const fd = new FormData();
    fd.append("image", file);
    return api
      .post("/uploads/image", fd, { headers: { "Content-Type": "multipart/form-data" } })
      .then(unwrap);
  },
};
