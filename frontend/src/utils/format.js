// Display helpers shared by the customer screens.

// Customer-facing labels. CREATED and CONFIRMED both read as "Booked":
// the customer has booked; whether the courier has confirmed it yet is shown
// in the status history instead.
export const CONSIGNMENT_STATUS_LABELS = {
  CREATED: "Booked",
  CONFIRMED: "Booked",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  FAILED_DELIVERY: "Failed delivery",
};

// Wording for individual entries in a parcel's status history.
export const HISTORY_LABELS = {
  CREATED: "Parcel booked",
  CONFIRMED: "Confirmed by courier",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  FAILED_DELIVERY: "Delivery attempt failed",
};

export const BOOKING_STATUS_LABELS = {
  CONFIRMED: "Slot confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Slot cancelled",
};

// Happy-path order used for the progress bar ("Booked" covers CREATED + CONFIRMED).
// Wording for agency staff and workers, who need "new" and "confirmed" apart
// (customers see both as "Booked").
export const STAFF_STATUS_LABELS = {
  CREATED: "New",
  CONFIRMED: "Confirmed",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  FAILED_DELIVERY: "Failed delivery",
  CANCELLED: "Cancelled",
};

export const DELIVERY_STEPS = ["CREATED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"];

// Position of a status on the progress bar (-1 for cancelled / failed).
export function stepIndex(status) {
  return DELIVERY_STEPS.indexOf(status === "CONFIRMED" ? "CREATED" : status);
}

// Mirrors the backend: delivered or cancelled consignments cannot be (re)booked.
export const isBookable = (status) => status !== "DELIVERED" && status !== "CANCELLED";

export function statusLabel(status) {
  return CONSIGNMENT_STATUS_LABELS[status] || status;
}

// "YYYY-MM-DD" for a Date in the user's local time zone.
export function toDateInput(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

// Parse "YYYY-MM-DD" as a local calendar date (not UTC midnight).
export function parseDateOnly(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatSlotDate(value, options = { weekday: "short", day: "numeric", month: "short" }) {
  if (!value) return "";
  return parseDateOnly(value).toLocaleDateString("en-IN", options);
}

// "14:30" -> "2:30 pm"
export function formatTime(value) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const date = new Date(2000, 0, 1, h, m);
  // Fixed to Indian English 12-hour time ("9:00 am") so a slot never reads as an
  // ambiguous "9:00 – 12:00" on devices set to a 24-hour locale.
  return date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function formatSlot(slot) {
  if (!slot) return "";
  return `${formatSlotDate(slot.date)} · ${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`;
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function historyLabel(status) {
  return HISTORY_LABELS[status] || statusLabel(status);
}

export function bookingStatusLabel(status) {
  return BOOKING_STATUS_LABELS[status] || status;
}

// "Good morning" etc. for the user's local time.
export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

// "Ravi Kumar · Hauz Khas Village, 110016"
export function destinationSummary(c) {
  const parts = (c.receiverAddress || "").split(",").map((p) => p.trim()).filter(Boolean);
  // Skip a leading house/flat number like "B-14" so the area name shows.
  const area = parts.find((p) => !/^[\w\s/-]*\d[\w\s/-]*$/.test(p) || p.length > 12) || parts[0] || "";
  return [c.receiverName, [area, c.receiverPostalCode].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
}

// A confirmed slot whose day is today or later (local time).
export function isUpcomingBooking(booking) {
  return booking?.status === "CONFIRMED" && booking.slot?.date >= toDateInput(new Date());
}

// Sort key for slots: "YYYY-MM-DD HH:mm"
export const slotKey = (slot) => `${slot?.date || ""} ${slot?.startTime || ""}`;
