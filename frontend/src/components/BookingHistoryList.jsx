import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { bookingStatusLabel, formatDateTime, formatSlotDate, formatTime } from "../utils/format";

const TONES = { CONFIRMED: "info", COMPLETED: "success", CANCELLED: "muted" };

// Delivery-slot bookings (GET /api/delivery/bookings), newest first.
export default function BookingHistoryList({ bookings }) {
  return (
    <ul className="booking-history">
      {bookings.map((b) => (
        <li key={b.id}>
          <Link to={`/customer/consignments/${b.consignmentId}`} className="booking-row">
            <div className="booking-when">
              <strong>{formatSlotDate(b.slot.date, { day: "numeric" })}</strong>
              <small>{formatSlotDate(b.slot.date, { month: "short" })}</small>
            </div>
            <div className="booking-main">
              <div className="booking-title">
                <strong>{formatTime(b.slot.startTime)} – {formatTime(b.slot.endTime)}</strong>
                <span className={`status-badge tone-${TONES[b.status] || "neutral"}`}>{bookingStatusLabel(b.status)}</span>
              </div>
              <small>
                <code>{b.consignment?.trackingNumber}</code> · {b.agency?.name}
              </small>
              <small className="booking-meta">
                {b.status === "CANCELLED" && b.cancelledAt
                  ? `Cancelled ${formatDateTime(b.cancelledAt)}`
                  : `Booked ${formatDateTime(b.bookedAt)}`}
              </small>
            </div>
            <ChevronRight size={18} className="row-chevron" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

// Newest booking activity first (the API orders by slot date).
export function sortBookingsByActivity(bookings) {
  const activity = (b) => b.cancelledAt || b.bookedAt || "";
  return [...bookings].sort((a, b) => (activity(a) < activity(b) ? 1 : -1));
}
