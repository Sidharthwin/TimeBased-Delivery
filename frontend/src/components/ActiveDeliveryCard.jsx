import { Link } from "react-router-dom";
import { AlertTriangle, CalendarPlus, Clock, LifeBuoy, MapPin, Truck, User, XCircle } from "lucide-react";
import { deliveryProgress, deliveryState, canScheduleSlot } from "../utils/delivery";
import { destinationSummary, formatSlot, formatSlotDate, statusLabel } from "../utils/format";

// One parcel still on its way: what's happening now, the booked window, who is
// delivering it, progress, and the slot actions the courier still allows.
export default function ActiveDeliveryCard({ consignment: c, onCancelSlot }) {
  const s = deliveryState(c);
  const progress = deliveryProgress(c.status);
  const canSchedule = canScheduleSlot(c.status);
  const detailUrl = `/customer/consignments/${c.id}`;
  const slotUrl = `${detailUrl}/slots`;
  const headingId = `delivery-${c.id}`;

  return (
    <article className={`delivery-card kind-${s.kind}`} aria-labelledby={headingId}>
      <div className="delivery-card-date" aria-hidden="true">
        {s.slot ? (
          <>
            <small>{formatSlotDate(s.slot.date, { weekday: "short" })}</small>
            <strong>{formatSlotDate(s.slot.date, { day: "numeric" })}</strong>
            <small>{formatSlotDate(s.slot.date, { month: "short" })}</small>
          </>
        ) : s.kind === "out" ? <Truck size={30} /> : <CalendarPlus size={30} />}
      </div>

      <div className="delivery-card-body">
        <p className="delivery-card-kicker">
          {s.kind === "failed" && <AlertTriangle size={15} aria-hidden="true" />}
          {s.kind === "out" && <Truck size={15} aria-hidden="true" />}
          {statusLabel(c.status)}
          <code>{c.trackingNumber}</code>
        </p>
        <h3 id={headingId} className="delivery-card-title">{s.title}</h3>
        <p className="delivery-card-detail">{s.detail}</p>
        {s.note && <p className="delivery-card-note">{s.note}</p>}

        <ul className="delivery-card-facts">
          <li><MapPin size={15} aria-hidden="true" /> To {destinationSummary(c)}</li>
          {c.deliveryPerson?.firstName && (
            <li><User size={15} aria-hidden="true" /> Delivery by {c.deliveryPerson.firstName}</li>
          )}
          {s.slot && (s.kind === "out" || s.kind === "failed") && (
            <li><Clock size={15} aria-hidden="true" /> Booked slot {formatSlot(s.slot)}</li>
          )}
        </ul>

        <p className="visually-hidden">
          Progress: step {progress.current + 1} of {progress.steps.length}, {progress.failed ? "delivery attempt failed" : progress.steps[progress.current]}.
        </p>
        <ol className={`delivery-steps${progress.failed ? " failed" : ""}`} aria-hidden="true">
          {progress.steps.map((label, i) => (
            <li key={label} className={i < progress.current ? "done" : i === progress.current ? "current" : ""}>
              <span>{label}</span>
            </li>
          ))}
        </ol>
        <p className="delivery-steps-short" aria-hidden="true">
          Step {progress.current + 1} of {progress.steps.length} · {progress.failed ? "Delivery attempt failed" : progress.steps[progress.current]}
        </p>
      </div>

      <div className="delivery-card-actions">
        <Link to={detailUrl} className={`${s.kind === "out" || !canSchedule ? "primary-button" : "secondary-button"} compact`}>
          Track parcel
        </Link>
        {canSchedule && !s.booking && (
          <Link to={slotUrl} className="primary-button compact"><CalendarPlus size={16} /> Choose a slot</Link>
        )}
        {canSchedule && s.booking && (
          <>
            <Link to={slotUrl} className={`${s.kind === "failed" || s.kind === "late" ? "primary-button" : "secondary-button"} compact`}>
              {s.kind === "failed" || s.kind === "late" ? "Choose a new slot" : "Change slot"}
            </Link>
            <button type="button" className="delivery-cancel" onClick={() => onCancelSlot(s.booking)}>
              <XCircle size={15} /> Cancel slot
            </button>
          </>
        )}
        <Link to={`/customer/support/new?consignment=${c.id}`} className="text-link delivery-help">
          <LifeBuoy size={15} /> Get help
        </Link>
      </div>
    </article>
  );
}
