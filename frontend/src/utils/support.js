// Customer care wording shared by customer, agency and platform screens.

export const CATEGORY_LABELS = {
  DELIVERY_DELAY: "Delivery delay",
  FAILED_DELIVERY: "Failed delivery",
  RESCHEDULING: "Rescheduling issue",
  BOOKING_PROBLEM: "Booking problem",
  TRACKING_ISSUE: "Parcel tracking issue",
  INCORRECT_INFORMATION: "Incorrect delivery information",
  OTHER: "Something else",
};

export const CATEGORY_HINTS = {
  DELIVERY_DELAY: "The parcel hasn't arrived in the booked time",
  FAILED_DELIVERY: "A delivery was attempted but didn't happen",
  RESCHEDULING: "Trouble changing or cancelling a slot",
  BOOKING_PROBLEM: "Something went wrong while booking",
  TRACKING_ISSUE: "Tracking looks wrong or hasn't updated",
  INCORRECT_INFORMATION: "An address, phone or name needs correcting",
  OTHER: "Anything else",
};

// Customer-facing status words; staff see the same words.
export const TICKET_STATUS_LABELS = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  AWAITING_CUSTOMER: "Awaiting customer",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

// What the customer should read for "awaiting customer".
export const CUSTOMER_STATUS_LABELS = { ...TICKET_STATUS_LABELS, AWAITING_CUSTOMER: "Replied — your turn" };

export const TICKET_TONES = {
  OPEN: "tone-warning",
  IN_PROGRESS: "tone-info",
  AWAITING_CUSTOMER: "tone-neutral",
  RESOLVED: "tone-success",
  CLOSED: "tone-muted",
};

export const PRIORITY_LABELS = { NORMAL: "Normal", HIGH: "High", URGENT: "Urgent" };

export const isTicketOpen = (status) => status === "OPEN" || status === "IN_PROGRESS" || status === "AWAITING_CUSTOMER";
