import { Link } from "react-router-dom";
import {
  AlertTriangle, ArrowRight, CalendarCheck, CalendarClock, CheckCircle2, CircleSlash, Package, PackageX, RefreshCw, Truck, UserRound, Users,
} from "lucide-react";
import AgencyShell from "./AgencyShell";
import StatTile from "../../components/StatTile";
import StatusBadge from "../../components/StatusBadge";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { formatSlotDate, formatTime } from "../../utils/format";
import { AGENCY_STATUS_LABELS, localToday, useAgencyContext } from "./agencyContext";

export default function AgencyOverview() {
  const { agency, isAdmin } = useAgencyContext();
  const today = localToday();
  const { data, loading, error, reload } = useApiData(() => agencyApi.overview({ date: today }));
  const c = data?.consignments;

  return (
    <AgencyShell
      title="Overview"
      subtitle={`${agency?.name ? `${agency.name} · ` : ""}${formatSlotDate(today, { weekday: "long", day: "numeric", month: "long" })}`}
      actions={
        <button type="button" className="secondary-button compact" onClick={() => reload()} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      }
    >
      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load the overview. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Consignments at a glance" aria-busy={loading}>
            <StatTile icon={Package} label="Total consignments" value={c?.total} loading={loading} />
            <StatTile icon={CalendarClock} label="Pending" hint="New or confirmed, not yet picked up" value={c?.pending} loading={loading} />
            <StatTile icon={Truck} label="Out for delivery" value={c?.outForDelivery} loading={loading} tone="amber" />
            <StatTile icon={CheckCircle2} label="Delivered" value={c?.delivered} loading={loading} tone="green" />
          </section>
          <section className="stat-grid" aria-label="Operations" aria-busy={loading}>
            <StatTile icon={CalendarCheck} label="Booked deliveries" hint="Confirmed slots from today on" value={data?.bookings.upcoming} loading={loading} />
            <StatTile icon={PackageX} label="Failed deliveries" hint="Waiting for a retry" value={c?.failed} loading={loading} />
            <StatTile icon={CircleSlash} label="Cancelled bookings" value={data?.bookings.cancelled} loading={loading} />
            <StatTile icon={Users} label="Active workers" value={data?.workers.active} loading={loading} />
          </section>

          {!loading && (c.needSlot > 0 || c.unassigned > 0 || data.workers.active === 0 || data.support.open > 0) && (
            <section className="attention-list" aria-label="Needs attention">
              {data.support.open > 0 && (
                <AttentionItem
                  to="/agency/support"
                  text={`${data.support.open} open customer care ${data.support.open === 1 ? "request" : "requests"}.`}
                  action="Open customer care"
                />
              )}
              {data.workers.active === 0 && (
                <AttentionItem to="/agency/workers" text="No active delivery workers. Add one so parcels can be assigned." action={isAdmin ? "Add a worker" : "View team"} />
              )}
              {c.unassigned > 0 && (
                <AttentionItem
                  to="/agency/consignments?assigned=no"
                  text={`${c.unassigned} open ${c.unassigned === 1 ? "parcel has" : "parcels have"} no delivery worker yet.`}
                  action="Assign workers"
                />
              )}
              {c.needSlot > 0 && (
                <AttentionItem
                  to="/agency/consignments?slot=none"
                  text={`${c.needSlot} open ${c.needSlot === 1 ? "parcel is" : "parcels are"} waiting for the customer to choose a delivery slot.`}
                  action="View parcels"
                />
              )}
            </section>
          )}

          <section className="panel" aria-labelledby="today-title">
            <div className="panel-header">
              <h2 id="today-title"><CalendarClock size={19} /> Today's delivery schedule</h2>
              <Link to="/agency/slots" className="text-link">Manage slots <ArrowRight size={15} /></Link>
            </div>
            {loading ? (
              <p className="muted">Loading…</p>
            ) : data.today.slots.length === 0 ? (
              <div className="upcoming-empty">
                <p>No delivery slots are set up for today.</p>
                {isAdmin && <Link to="/agency/slots" className="text-link">Create slots <ArrowRight size={15} /></Link>}
              </div>
            ) : (
              <ol className="schedule">
                {data.today.slots.map((slot) => (
                  <ScheduleSlot key={slot.id} slot={slot} deliveries={data.today.deliveries.filter((d) => d.slotId === slot.id)} />
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </AgencyShell>
  );
}

function AttentionItem({ to, text, action }) {
  return (
    <div className="attention-item">
      <AlertTriangle size={20} aria-hidden="true" />
      <p>{text}</p>
      <Link to={to} className="text-link">{action} <ArrowRight size={15} /></Link>
    </div>
  );
}

function ScheduleSlot({ slot, deliveries }) {
  const pct = slot.capacity ? Math.min(100, Math.round((slot.booked / slot.capacity) * 100)) : 0;
  return (
    <li className={`schedule-slot${slot.isActive ? "" : " inactive"}`}>
      <div className="schedule-head">
        <strong>{formatTime(slot.startTime)} – {formatTime(slot.endTime)}</strong>
        <span className="capacity-text">{slot.booked} of {slot.capacity} booked{slot.isActive ? "" : " · closed to new bookings"}</span>
        <span className="capacity-bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
      </div>
      {deliveries.length === 0 ? (
        <p className="muted schedule-empty">No deliveries booked in this slot.</p>
      ) : (
        <ul className="schedule-items">
          {deliveries.map((d) => (
            <li key={d.bookingId}>
              <Link to={`/agency/consignments/${d.consignment.id}`} className="schedule-item">
                <StatusBadge status={d.consignment.status} labels={AGENCY_STATUS_LABELS} />
                <span className="schedule-to">
                  {d.consignment.receiverName} · {d.consignment.receiverPostalCode}
                  <code>{d.consignment.trackingNumber}</code>
                </span>
                <span className={`schedule-worker${d.worker ? "" : " unassigned"}`}>
                  <UserRound size={15} /> {d.worker?.name || "Unassigned"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
