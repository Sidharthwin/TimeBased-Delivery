// Display helpers shared by the customer screens.

export const CONSIGNMENT_STATUS_LABELS = {
  CREATED: "Created",
  CONFIRMED: "Confirmed",
  PICKED_UP: "Picked up",
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  FAILED_DELIVERY: "Delivery failed",
};

// Happy-path order used for the progress bar.
export const DELIVERY_STEPS = ["CREATED", "CONFIRMED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"];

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
  return parseDateOnly(value).toLocaleDateString(undefined, options);
}

// "14:30" -> "2:30 PM"
export function formatTime(value) {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const date = new Date(2000, 0, 1, h, m);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function formatSlot(slot) {
  if (!slot) return "";
  return `${formatSlotDate(slot.date)} · ${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`;
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
