import { createContext, useContext } from "react";
import { STAFF_STATUS_LABELS, toDateInput } from "../../utils/format";

// { agency: { id, name, slug } | null, role: "AGENCY_ADMIN" | "DISPATCHER", isAdmin }
export const AgencyContext = createContext({ agency: null, role: null, isAdmin: false });

export const useAgencyContext = () => useContext(AgencyContext);

// The agency's working day is the browser's local calendar date.
export const localToday = () => toDateInput(new Date());

// What agency staff may change. DELIVERED / FAILED_DELIVERY are recorded only
// by the assigned worker (the backend enforces this too).
export const AGENCY_NEXT_STATUS = {
  CREATED: [{ status: "CONFIRMED", label: "Confirm parcel" }],
  CONFIRMED: [{ status: "PICKED_UP", label: "Mark picked up" }],
  PICKED_UP: [{ status: "IN_TRANSIT", label: "Mark in transit" }],
  IN_TRANSIT: [{ status: "OUT_FOR_DELIVERY", label: "Send out for delivery" }],
  FAILED_DELIVERY: [
    { status: "OUT_FOR_DELIVERY", label: "Retry delivery" },
    { status: "IN_TRANSIT", label: "Return to hub" },
  ],
  OUT_FOR_DELIVERY: [],
  DELIVERED: [],
  CANCELLED: [],
};

export const canCancel = (status) => status === "CREATED" || status === "CONFIRMED";

export const AGENCY_STATUS_LABELS = STAFF_STATUS_LABELS;

export const CONSIGNMENT_STATUS_ORDER = Object.keys(AGENCY_STATUS_LABELS);
