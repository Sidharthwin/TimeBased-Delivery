import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, CalendarPlus, MapPin } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { destinationSummary, formatSlotDate, formatTime, isBookable } from "../utils/format";

// One parcel: tracking number, status, delivery date and slot, destination.
// Dates come only from the booked slot; nothing is estimated.
export default function ParcelCard({ consignment: c }) {
  const booking = c.activeBooking;
  const needsSlot = !booking && isBookable(c.status);

  return (
    <article className={`parcel-card${needsSlot ? " needs-slot" : ""}`}>
      <header className="parcel-card-head">
        <StatusBadge status={c.status} />
        <code title="Tracking number">{c.trackingNumber}</code>
      </header>

      <p className="parcel-dest">
        <MapPin size={17} />
        <span>{destinationSummary(c)}</span>
      </p>

      <div className="parcel-slot">
        {booking ? (
          <>
            <CalendarClock size={18} />
            <div>
              <small>{c.status === "DELIVERED" ? "Delivered in slot" : "Delivery date"}</small>
              <strong>{formatSlotDate(booking.slot.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</strong>
              <span>{formatTime(booking.slot.startTime)} – {formatTime(booking.slot.endTime)}</span>
            </div>
          </>
        ) : needsSlot ? (
          <>
            <CalendarPlus size={18} />
            <div>
              <small>Delivery date</small>
              <strong>Not chosen yet</strong>
            </div>
          </>
        ) : (
          <>
            <CalendarClock size={18} />
            <div>
              <small>Delivery date</small>
              <strong>No slot</strong>
            </div>
          </>
        )}
      </div>

      <footer className="parcel-card-actions">
        {needsSlot && (
          <Link className="primary-button compact" to={`/customer/consignments/${c.id}/slots`}>
            Choose a slot
          </Link>
        )}
        <Link className="secondary-button compact" to={`/customer/consignments/${c.id}`}>
          View details <ArrowRight size={16} />
        </Link>
      </footer>
    </article>
  );
}
