import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import AgencyShell from "./AgencyShell";
import StatusBadge from "../../components/StatusBadge";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { bookingStatusLabel, formatDateTime, formatSlotDate, formatTime } from "../../utils/format";
import { AGENCY_STATUS_LABELS, localToday } from "./agencyContext";

const STATUSES = [
  { id: "", label: "All" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CANCELLED", label: "Cancelled" },
];
const BOOKING_TONES = { CONFIRMED: "tone-info", COMPLETED: "tone-success", CANCELLED: "tone-muted" };

// Delivery-slot bookings, filtered by the backend (status and slot date).
export default function AgencyBookings() {
  const [params, setParams] = useSearchParams();
  const status = STATUSES.some((s) => s.id === params.get("status")) ? params.get("status") : "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") ? params.get("date") : "";
  const { data, loading, error, reload } = useApiData(
    () => agencyApi.listBookings({ status: status || undefined, date: date || undefined }),
    { key: `${status}|${date}`, initial: [] }
  );

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
  }

  return (
    <AgencyShell title="Bookings" subtitle="Delivery slots customers have booked with you, earliest first.">
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Booking status">
          {STATUSES.map((s) => (
            <button key={s.label} type="button" aria-pressed={status === s.id} className={`filter-chip${status === s.id ? " active" : ""}`} onClick={() => update({ status: s.id })}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="toolbar-fields">
          <label className="input-label inline-label" htmlFor="booking-date">Slot date</label>
          <div className="input-wrap date-wrap">
            <input id="booking-date" type="date" value={date} onChange={(e) => update({ date: e.target.value })} />
          </div>
          {date ? (
            <button type="button" className="secondary-button compact" onClick={() => update({ date: "" })}>All dates</button>
          ) : (
            <button type="button" className="secondary-button compact" onClick={() => update({ date: localToday() })}>Today</button>
          )}
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load bookings. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? (
          <p className="muted">Loading bookings…</p>
        ) : data.length === 0 ? (
          <p className="muted">{status || date ? "No bookings match these filters." : "No bookings yet."}</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Slot</th>
                  <th scope="col">Parcel</th>
                  <th scope="col">Parcel status</th>
                  <th scope="col">Booking</th>
                  <th scope="col">Booked / cancelled</th>
                </tr>
              </thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b.id}>
                    <td>{formatSlotDate(b.slot.date)}<small>{formatTime(b.slot.startTime)} – {formatTime(b.slot.endTime)}</small></td>
                    <td><Link to={`/agency/consignments/${b.consignmentId}`} className="row-link"><code>{b.consignment?.trackingNumber}</code></Link></td>
                    <td>{b.consignment && <StatusBadge status={b.consignment.status} labels={AGENCY_STATUS_LABELS} />}</td>
                    <td><span className={`status-badge ${BOOKING_TONES[b.status]}`}>{bookingStatusLabel(b.status)}</span></td>
                    <td>{formatDateTime(b.cancelledAt || b.bookedAt)}<small>{b.cancelledAt ? "Cancelled" : "Booked"}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AgencyShell>
  );
}
