import api from "./api.js";

const unwrap = (res) => res.data?.data;

/** Guide-facing + applicant-facing endpoints (any authenticated user). */
export const guideApi = {
  // Applicant
  apply:         (payload) => api.post("/guides/apply", payload).then(unwrap),
  myApplication: () => api.get("/guides/my-application").then(unwrap),

  // Approved guide
  myBookings:    () => api.get("/guides/my-bookings").then(unwrap),
  myProfile:     () => api.get("/guides/my-profile").then(unwrap),
  setAvailability: (available) => api.patch("/guides/availability", { available }).then(unwrap),
};
