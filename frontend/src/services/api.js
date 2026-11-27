// Reusable API client for the courier backend.
// Every request goes through `request()`, which adds the JSON headers and the
// Bearer token, parses the response and throws an ApiError on failure.

import { getToken } from "./session";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 means the request never reached the server
    this.data = data;
  }
}

// The auth context registers a handler so an expired token logs the user out.
let unauthorizedHandler = null;

export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

// ---- Core request --------------------------------------------------------

export async function request(path, { method = "GET", body, query, auth = true, headers, signal } = {}) {
  let url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") params.append(key, value);
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const finalHeaders = { Accept: "application/json", ...headers };
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";

  const token = auth ? getToken() : null;
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: finalHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Unable to reach the server. Please check your connection.", 0, null);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token && unauthorizedHandler) {
      unauthorizedHandler();
    }
    // 502/503/504 with no JSON body means the dev proxy couldn't reach the
    // backend (usually it isn't running), not that the request was invalid.
    const gatewayError = [502, 503, 504].includes(response.status) && typeof data?.success !== "boolean";
    const message = gatewayError
      ? "The server is unavailable right now. Please try again in a moment."
      : data?.message || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }

  return data;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  put: (path, body, options) => request(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
};

// ---- Auth endpoints ------------------------------------------------------

export const authApi = {
  register: ({ name, email, password }) =>
    api.post("/auth/register", { name, email, password }, { auth: false }),
  login: ({ email, password }) =>
    api.post("/auth/login", { email, password }, { auth: false }),
  google: (credential) =>
    api.post("/auth/google", { credential }, { auth: false }),
  me: () => api.get("/auth/me"),
};

// ---- Platform admin endpoints -------------------------------------------

export const adminApi = {
  listAgencies: () => api.get("/agencies"),
  // body: { name, slug, admin: { name, email, password } }
  createAgency: (body) => api.post("/agencies", body),
};

// ---- Customer endpoints --------------------------------------------------

export const customerApi = {
  listConsignments: () => api.get("/consignments"),
  getConsignment: (id) => api.get(`/consignments/${encodeURIComponent(id)}`),
  // body: sender*/receiver* fields, packageDescription, packageWeight (number), agencyId
  createConsignment: (body) => api.post("/consignments", body),
  // Agencies whose service areas cover every given postal code.
  servingAgencies: (postalCodes) =>
    api.get("/agencies/serving", { query: { postalCodes: postalCodes.join(",") } }),
  availableSlots: ({ agencyId, date }) =>
    api.get("/delivery/delivery-slots/available", { query: { agencyId, date }, auth: false }),
  createBooking: ({ consignmentId, slotId }) =>
    api.post("/delivery/bookings", { consignmentId, slotId }),
  cancelBooking: (bookingId) => api.delete(`/delivery/bookings/${encodeURIComponent(bookingId)}`),
  rescheduleBooking: (bookingId, slotId) =>
    api.post(`/delivery/bookings/${encodeURIComponent(bookingId)}/reschedule`, { slotId }),
};

// ---- Public tracking -----------------------------------------------------

export const trackingApi = {
  track: (trackingNumber) =>
    api.get(`/consignments/track/${encodeURIComponent(trackingNumber)}`, { auth: false }),
};
