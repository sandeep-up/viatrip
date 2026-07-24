import api from "./api.js";

const unwrap = (res) => res.data?.data;

export const authApi = {
  register: (payload)         => api.post("/auth/register", payload).then(unwrap),
  login:    (payload)         => api.post("/auth/login", payload).then(unwrap),
  beginOtp: (payload)         => api.post("/auth/otp/begin", payload).then(unwrap),
  verifyOtp:(payload)         => api.post("/auth/otp/verify", payload).then(unwrap),
  refresh:  ()                => api.post("/auth/refresh").then(unwrap),
  logout:   ()                => api.post("/auth/logout").then(unwrap),
  me:       ()                => api.get("/auth/me").then(unwrap),

  sendVerification:    (channel)        => api.post("/auth/verify/send", { channel }).then(unwrap),
  confirmVerification: (channel, code)  => api.post("/auth/verify/confirm", { channel, code }).then(unwrap),

  forgotPassword: (email)   => api.post("/auth/forgot-password", { email }).then(unwrap),
  resetPassword:  (payload) => api.post("/auth/reset-password", payload).then(unwrap),
  googleLogin:    (credential) => api.post("/auth/google", { credential }).then(unwrap),
  googleConfig:   () => api.get("/auth/google/config").then(unwrap),
};
