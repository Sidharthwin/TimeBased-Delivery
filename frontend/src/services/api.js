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
  overview: () => api.get("/admin/overview"),

  // Agencies. status: "active" | "inactive"; q matches name, slug or PIN code.
  listAgencies: ({ q, status } = {}) => api.get("/admin/agencies", { query: { q, status } }),
  // body: { name, slug, description?, contactEmail?, contactPhone?, address?, logoUrl?, isActive?,
  //         admin: { name, email, password }, serviceAreas?: [{ postalCode, name, city, state }] }
  createAgency: (body) => api.post("/admin/agencies", body),
  getAgency: (agencyId) => api.get(`/admin/agencies/${encodeURIComponent(agencyId)}`),
  updateAgency: (agencyId, fields) => api.patch(`/admin/agencies/${encodeURIComponent(agencyId)}`, fields),
  setAgencyActive: (agencyId, isActive) => api.patch(`/admin/agencies/${encodeURIComponent(agencyId)}/status`, { isActive }),
  // Only succeeds for an agency that never handled a parcel; otherwise deactivate.
  deleteAgency: (agencyId) => api.delete(`/admin/agencies/${encodeURIComponent(agencyId)}`),
  addServiceArea: (agencyId, area) => api.post(`/admin/agencies/${encodeURIComponent(agencyId)}/service-areas`, area),

  // Customers. status: current | active | inactive | deleted; q: name, email or phone.
  listCustomers: ({ q, status, page } = {}) => api.get("/admin/customers", { query: { q, status, page } }),
  getCustomer: (customerId) => api.get(`/admin/customers/${encodeURIComponent(customerId)}`),
  setCustomerActive: (customerId, isActive) => api.patch(`/admin/customers/${encodeURIComponent(customerId)}/status`, { isActive }),
  // Soft delete: wipes personal details, keeps parcels and bookings.
  deleteCustomer: (customerId) => api.delete(`/admin/customers/${encodeURIComponent(customerId)}`),

  // Operations across all agencies. flag: overdue | failed | unassigned.
  listConsignments: ({ agencyId, status, flag, q, page } = {}) =>
    api.get("/admin/consignments", { query: { agencyId, status, flag, q, page } }),
  listBookings: ({ agencyId, status, date, page } = {}) => api.get("/admin/bookings", { query: { agencyId, status, date, page } }),
  coverage: ({ q } = {}) => api.get("/admin/coverage", { query: { q } }),
  auditLogs: ({ entityType, entityId, page } = {}) => api.get("/admin/audit-logs", { query: { entityType, entityId, page } }),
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
  // Every delivery-slot booking the customer has made. status: CONFIRMED | CANCELLED | COMPLETED
  listBookings: ({ status } = {}) => api.get("/delivery/bookings", { query: { status } }),
  cancelBooking: (bookingId) => api.delete(`/delivery/bookings/${encodeURIComponent(bookingId)}`),
  rescheduleBooking: (bookingId, slotId) =>
    api.post(`/delivery/bookings/${encodeURIComponent(bookingId)}/reschedule`, { slotId }),
};

// ---- Agency admin / dispatcher endpoints ---------------------------------
// Every call is scoped by the backend to the agency in the signed-in token.

const id = (value) => encodeURIComponent(value);

export const agencyApi = {
  // `date` is the browser's local YYYY-MM-DD so "today" matches the wall clock.
  overview: ({ date } = {}) => api.get("/delivery/agency/overview", { query: { date } }),
  reports: ({ days, date } = {}) => api.get("/delivery/agency/reports", { query: { days, date } }),

  // Consignments. q searches tracking number, receiver, PIN code and customer.
  // assigned: "yes" | "no"; slot: "booked" | "none" (the "no"/"none" queues list open parcels only).
  listConsignments: ({ status, q, assigned, slot, page, limit } = {}) =>
    api.get("/agency/consignments", { query: { status, q, assigned, slot, page, limit } }),
  getConsignment: (consignmentId) => api.get(`/consignments/${id(consignmentId)}`),
  // Agency staff may move parcels up to OUT_FOR_DELIVERY or cancel them;
  // DELIVERED / FAILED_DELIVERY are recorded by the assigned worker.
  updateStatus: (consignmentId, status) => api.patch(`/agency/consignments/${id(consignmentId)}/status`, { status }),
  assignWorker: (consignmentId, employeeId) =>
    api.post(`/delivery/agency/consignments/${id(consignmentId)}/assignment`, { employeeId }),

  // Bookings, assignments and delivery attempts.
  listBookings: ({ status, date } = {}) => api.get("/delivery/agency/bookings", { query: { status, date } }),
  listAssignments: ({ active } = {}) => api.get("/delivery/agency/assignments", { query: { active } }),
  listAttempts: ({ date, consignmentId } = {}) =>
    api.get("/delivery/agency/delivery-attempts", { query: { date, consignmentId } }),

  // Delivery slots. Times are 24-hour "HH:mm"; capacity is a whole number.
  listSlots: ({ date } = {}) => api.get("/delivery/agency/delivery-slots", { query: { date } }),
  createSlot: ({ date, startTime, endTime, capacity }) =>
    api.post("/delivery/agency/delivery-slots", { date, startTime, endTime, capacity }),
  updateSlot: (slotId, fields) => api.patch(`/delivery/agency/delivery-slots/${id(slotId)}`, fields),
  deactivateSlot: (slotId) => api.patch(`/delivery/agency/delivery-slots/${id(slotId)}/deactivate`),
  activateSlot: (slotId) => api.patch(`/delivery/agency/delivery-slots/${id(slotId)}/activate`),

  // Team. role: DELIVERY_WORKER | DISPATCHER. membershipId is the AgencyUser id from listEmployees.
  listEmployees: () => api.get("/agencies/employees"),
  createEmployee: ({ name, email, password, role }) => api.post("/agencies/employees", { name, email, password, role }),
  setEmployeeActive: (membershipId, isActive) => api.patch(`/agencies/employees/${id(membershipId)}/status`, { isActive }),

  // Serviceable PIN codes.
  listServiceAreas: () => api.get("/agencies/service-areas"),
  createServiceArea: ({ name, city, state, postalCode }) =>
    api.post("/agencies/service-areas", { name, city, state, postalCode }),
};

// ---- Customer care -------------------------------------------------------
// Tickets about a parcel are routed by the server to that parcel's agency.

export const supportApi = {
  // Active agencies for a general request ({ id, name, usedBefore }).
  agencies: () => api.get("/support/agencies"),
  // status: "open" | "closed"
  listTickets: ({ status } = {}) => api.get("/support/tickets", { query: { status } }),
  // body: { category, subject, message, consignmentId? , agencyId? }
  createTicket: (body) => api.post("/support/tickets", body),
  getTicket: (ticketId) => api.get(`/support/tickets/${id(ticketId)}`),
  reply: (ticketId, body) => api.post(`/support/tickets/${id(ticketId)}/messages`, { body }),
  close: (ticketId) => api.post(`/support/tickets/${id(ticketId)}/close`),
};

// Staff side, shared shape for agency (/support/agency) and platform (/support/admin).
// list query: { status: "open" | <STATUS>, q, assigned: "me" | "none", scope: "platform", agencyId, page }
const staffSupport = (base) => ({
  listTickets: (query = {}) => api.get(`/support/${base}/tickets`, { query }),
  getTicket: (ticketId) => api.get(`/support/${base}/tickets/${id(ticketId)}`),
  // status after reply: IN_PROGRESS | AWAITING_CUSTOMER | RESOLVED
  reply: (ticketId, { body, status }) => api.post(`/support/${base}/tickets/${id(ticketId)}/messages`, { body, status }),
  // fields: { status?, priority?, assignedToId? (agency only) }
  update: (ticketId, fields) => api.patch(`/support/${base}/tickets/${id(ticketId)}`, fields),
});

export const agencySupportApi = { ...staffSupport("agency"), agents: () => api.get("/support/agency/agents") };
export const platformSupportApi = staffSupport("admin");

// ---- Delivery worker endpoints --------------------------------------------
// Only parcels actively assigned to the signed-in worker are returned.

export const workerApi = {
  // { data: [{ assignmentId, assignedAt, consignment: {..., slot} }], agency: { id, name } }
  listDeliveries: () => api.get("/delivery/worker/consignments"),
  getDelivery: (consignmentId) => api.get(`/delivery/worker/consignments/${id(consignmentId)}`),
  // status: PICKED_UP | IN_TRANSIT | OUT_FOR_DELIVERY
  updateStatus: (consignmentId, status) => api.patch(`/delivery/worker/consignments/${id(consignmentId)}/status`, { status }),
  // status: SUCCESSFUL | FAILED (failureReason required when FAILED)
  recordAttempt: (consignmentId, { status, failureReason, notes }) =>
    api.post(`/delivery/worker/consignments/${id(consignmentId)}/attempts`, { status, failureReason, notes }),
  // The worker's own attempts; `date` is the local YYYY-MM-DD.
  listAttempts: ({ date } = {}) => api.get("/delivery/worker/attempts", { query: { date } }),
};

// ---- Public tracking -----------------------------------------------------

export const trackingApi = {
  track: (trackingNumber) =>
    api.get(`/consignments/track/${encodeURIComponent(trackingNumber)}`, { auth: false }),
};
