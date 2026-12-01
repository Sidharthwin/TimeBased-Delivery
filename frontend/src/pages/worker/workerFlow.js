import { toDateInput } from "../../utils/format";

export const localToday = () => toDateInput(new Date());

// The single next step a worker can take for each status. The backend allows
// workers PICKED_UP → IN_TRANSIT → OUT_FOR_DELIVERY, then a delivery attempt.
export const NEXT_STEP = {
  CONFIRMED: { status: "PICKED_UP", label: "Picked up from sender", hint: "Tap once you have collected the parcel from the sender." },
  PICKED_UP: { status: "IN_TRANSIT", label: "On the way", hint: "Tap when the parcel leaves for the delivery area." },
  IN_TRANSIT: { status: "OUT_FOR_DELIVERY", label: "Out for delivery", hint: "Tap when you set off to the receiver's address." },
};

export const canAttempt = (status) => status === "OUT_FOR_DELIVERY" || status === "FAILED_DELIVERY";

export const FAILURE_REASONS = [
  "Receiver not at home",
  "Address could not be found",
  "Receiver refused the parcel",
  "Receiver asked to deliver later",
  "Area could not be reached",
  "Other",
];

// Group active deliveries for the worker's day, each group in time order.
export function groupDeliveries(rows, today = localToday()) {
  const byWindow = (a, b) => `${a.consignment.slot.date} ${a.consignment.slot.startTime}`.localeCompare(`${b.consignment.slot.date} ${b.consignment.slot.startTime}`);
  const withSlot = rows.filter((r) => r.consignment.slot);
  return {
    today: withSlot.filter((r) => r.consignment.slot.date === today).sort(byWindow),
    overdue: withSlot.filter((r) => r.consignment.slot.date < today).sort(byWindow),
    later: withSlot.filter((r) => r.consignment.slot.date > today).sort(byWindow),
    noSlot: rows.filter((r) => !r.consignment.slot).sort((a, b) => a.assignedAt.localeCompare(b.assignedAt)),
  };
}

// Google Maps search for the address; opens the phone's maps app. No key needed.
export const mapsLink = (address, postalCode) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${postalCode}, India`)}`;

export const telLink = (phone) => `tel:${String(phone).replace(/[^\d+]/g, "")}`;
