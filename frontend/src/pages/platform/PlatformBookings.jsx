import { RefreshCw } from "lucide-react";
import PlatformShell from "./PlatformShell";
import Pager from "../../components/Pager";
import StatusBadge from "../../components/StatusBadge";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/api";
import { STAFF_STATUS_LABELS, bookingStatusLabel, formatDateTime, formatSlotDate, formatTime } from "../../utils/format";

const STATUSES = [
  { id: "", label: "All" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CANCELLED", label: "Cancelled" },
];
const TONES = { CONFIRMED: "tone-info", COMPLETED: "tone-success", CANCELLED: "tone-muted" };

// Delivery-slot bookings across every agency, newest slot first.
export default function PlatformBookings() {
  const [params, update] = useUrlFilters();
  const status = STATUSES.some((s) => s.id === params.get("status")) ? params.get("status") : "";
  const agencyId = params.get("agencyId") || "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") ? params.get("date") : "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const agencies = useApiData(() => adminApi.listAgencies(), { initial: [] });
  const { data, loading, error, reload } = useApiData(
    () => adminApi.listBookings({ agencyId: agencyId || undefined, status: status || undefined, date: date || undefined, page }),
    { key: JSON.stringify({ agencyId, status, date, page }), select: (res) => res, initial: null }
  );
  const rows = data?.data || [];

  return (
    <PlatformShell title="All bookings" subtitle="Delivery slots customers booked with any agency.">
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Booking status">
          {STATUSES.map((s) => (
            <button key={s.label} type="button" aria-pressed={status === s.id} className={`filter-chip${status === s.id ? " active" : ""}`} onClick={() => update({ status: s.id, page: "" })}>{s.label}</button>
          ))}
        </div>
        <div className="toolbar-fields">
          <label className="visually-hidden" htmlFor="b-agency">Agency</label>
          <div className="input-wrap select-wrap">
            <select id="b-agency" value={agencyId} onChange={(e) => update({ agencyId: e.target.value, page: "" })}>
              <option value="">All agencies</option>
              {agencies.data.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <label className="visually-hidden" htmlFor="b-date">Slot date</label>
          <div className="input-wrap date-wrap"><input id="b-date" type="date" value={date} onChange={(e) => update({ date: e.target.value, page: "" })} /></div>
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load bookings. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? <p className="muted">Loading…</p> : rows.length === 0 ? (
          <p className="muted">No bookings match these filters.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th scope="col">Slot</th><th scope="col">Parcel</th><th scope="col">Agency</th><th scope="col">Customer</th><th scope="col">Booking</th><th scope="col">Parcel status</th><th scope="col">Booked</th></tr></thead>
                <tbody>
                  {rows.map((b) => (
                    <tr key={b.id}>
                      <td>{formatSlotDate(b.slot.date)}<small>{formatTime(b.slot.startTime)} – {formatTime(b.slot.endTime)}</small></td>
                      <td><code>{b.consignment?.trackingNumber}</code></td>
                      <td>{b.agency?.name}</td>
                      <td>{b.customer?.name || "—"}<small>{b.customer?.email}</small></td>
                      <td><span className={`status-badge ${TONES[b.status]}`}>{bookingStatusLabel(b.status)}</span></td>
                      <td>{b.consignment && <StatusBadge status={b.consignment.status} labels={STAFF_STATUS_LABELS} />}</td>
                      <td>{formatDateTime(b.bookedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager pagination={data.pagination} noun="booking" onPage={(p) => update({ page: p > 1 ? String(p) : "" })} />
          </>
        )}
      </section>
    </PlatformShell>
  );
}
