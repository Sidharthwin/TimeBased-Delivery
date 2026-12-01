// What a customer should read about an active parcel, and what they may do
// with its slot. Mirrors the backend rules in bookings.controller.js.
import { formatDateTime, formatSlotDate, formatTime, isBookable, slotKey, toDateInput } from "./format";

// Once the courier has set off, the window is fixed (the server refuses changes).
export const canScheduleSlot = (status) => isBookable(status) && status !== "OUT_FOR_DELIVERY";

export const isActiveParcel = (c) => isBookable(c.status);

const STEPS = ["Booked", "Picked up", "In transit", "Out for delivery", "Delivered"];
const STEP_OF = {
  CREATED: 0, CONFIRMED: 0, PICKED_UP: 1, IN_TRANSIT: 2, OUT_FOR_DELIVERY: 3, FAILED_DELIVERY: 3, DELIVERED: 4,
};

export function deliveryProgress(status) {
  const current = STEP_OF[status] ?? 0;
  return { steps: STEPS, current, failed: status === "FAILED_DELIVERY" };
}

// The kind of attention a parcel needs; also its sort order on the home page.
const RANK = { out: 0, failed: 1, late: 2, today: 3, scheduled: 4, noslot: 5 };

export function deliveryState(c, today = toDateInput(new Date())) {
  const booking = c.activeBooking?.status === "CONFIRMED" ? c.activeBooking : null;
  const slot = booking?.slot;
  const window = slot ? `${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}` : "";
  const day = slot
    ? slot.date === today ? "Today" : formatSlotDate(slot.date, { weekday: "long", day: "numeric", month: "long" })
    : "";
  const courier = c.agency?.name || "Your courier";
  const person = c.deliveryPerson?.firstName;

  if (c.status === "OUT_FOR_DELIVERY") {
    return {
      kind: "out",
      title: slot?.date === today ? `Arriving today, ${window}` : "On its way to you",
      detail: person ? `${person} from ${courier} is bringing it now.` : `${courier} is bringing it now.`,
      note: "The courier has set off, so the slot can't be changed now.",
      booking, slot,
    };
  }
  if (c.status === "FAILED_DELIVERY") {
    const a = c.lastAttempt?.status === "FAILED" ? c.lastAttempt : null;
    return {
      kind: "failed",
      title: "We couldn't deliver it",
      detail: a
        ? `${courier} tried on ${formatDateTime(a.attemptedAt)}${a.failureReason ? ` · ${a.failureReason}` : ""}.`
        : `${courier} couldn't complete the delivery.`,
      note: booking ? "Choose a new slot and they'll try again." : "Choose a slot and they'll try again.",
      booking, slot,
    };
  }
  if (slot && slot.date < today) {
    return {
      kind: "late",
      title: "Your delivery slot has passed",
      detail: `It was booked for ${formatSlotDate(slot.date)}, ${window}, and hasn't been delivered yet.`,
      note: "Pick a new slot, or ask the courier what's happening.",
      booking, slot,
    };
  }
  if (slot) {
    return {
      kind: slot.date === today ? "today" : "scheduled",
      title: `${day}, ${window}`,
      detail: person ? `${courier} · ${person} will deliver it.` : `${courier} will deliver it.`,
      note: "",
      booking, slot,
    };
  }
  return {
    kind: "noslot",
    title: "Choose a delivery time",
    detail: `${courier} has your parcel. Pick a slot when someone will be home.`,
    note: "",
    booking: null, slot: null,
  };
}

// Active parcels, most urgent first; within a kind, the earliest slot first.
export function sortActive(consignments, today) {
  return consignments
    .filter(isActiveParcel)
    .map((c) => ({ c, s: deliveryState(c, today) }))
    .sort((a, b) => RANK[a.s.kind] - RANK[b.s.kind] || slotKey(a.s.slot).localeCompare(slotKey(b.s.slot)))
    .map(({ c }) => c);
}
