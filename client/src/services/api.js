import axios from "axios";

/**
 * Central axios instance. Every service (auth, packages, bookings…) imports
 * from here so headers, base URL and interceptors stay consistent.
 *
 *  - `withCredentials: true` → refresh_token cookie is sent to /auth/refresh
 *  - the access token is held in memory only (never localStorage) and injected
 *    on every request via the request interceptor
 *  - a single response interceptor transparently refreshes an expired access
 *    token and replays the original request once
 */

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1",
  withCredentials: true,
  timeout: 15_000,
});

let accessToken = null;
let onUnauthorized = null;

export function setAccessToken(token) {
  accessToken = token;
}
export function getAccessToken() {
  return accessToken;
}
export function setOnUnauthorized(cb) {
  onUnauthorized = cb;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

/**
 * Refresh-on-401. Guards against parallel refreshes with a shared promise so
 * a burst of failing requests only triggers one /auth/refresh call.
 */
let refreshInFlight = null;

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isRefreshCall = original?.url?.endsWith("/auth/refresh");

    if (status !== 401 || original?._retried || isRefreshCall) {
      throw error;
    }

    original._retried = true;
    try {
      if (!refreshInFlight) {
        refreshInFlight = api.post("/auth/refresh").finally(() => {
          refreshInFlight = null;
        });
      }
      const { data } = await refreshInFlight;
      setAccessToken(data?.data?.accessToken);
      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch (refreshErr) {
      setAccessToken(null);
      onUnauthorized?.();
      throw refreshErr;
    }
  }
);

export default api;
