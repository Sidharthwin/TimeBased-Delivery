import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, Clock, MapPin, PackageCheck, RefreshCw } from "lucide-react";
import WorkerShell from "./WorkerShell";
import StatusBadge from "../../components/StatusBadge";
import { useAuth } from "../../auth/useAuth";
import { useApiData } from "../../hooks/useApiData";
import { workerApi } from "../../services/api";
import { STAFF_STATUS_LABELS, formatSlotDate, formatTime, greeting } from "../../utils/format";
import { groupDeliveries, localToday } from "./workerFlow";

export default function WorkerHome() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const today = localToday();
  const { data, loading, error, reload } = useApiData(() => workerApi.listDeliveries(), { select: (res) => res, initial: null });
  const rows = data?.data || [];
  const groups = groupDeliveries(rows, today);
  const firstName = (user?.name || "").trim().split(/\s+/)[0];

  // A message handed over from the delivery page (e.g. "Delivered").
  const [flash] = useState(location.state?.flash || "");
  useEffect(() => {
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  return (
    <WorkerShell
      title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
      subtitle={`${data?.agency?.name ? `${data.agency.name} · ` : ""}${formatSlotDate(today, { weekday: "long", day: "numeric", month: "long" })}`}
    >
      {flash && <div className="form-success" role="status">{flash}</div>}

      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load your deliveries. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : loading ? (
        <p className="muted">Loading your deliveries…</p>
      ) : (
        <>
          <div className="worker-summary" aria-live="polite">
            <p>
              <strong>{groups.today.length}</strong> {groups.today.length === 1 ? "delivery" : "deliveries"} today
              {groups.overdue.length > 0 && <span> · <strong>{groups.overdue.length}</strong> overdue</span>}
            </p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}>
              <RefreshCw size={16} /> Refresh
            </button>
          </div>

          {rows.length === 0 ? (
            <div className="panel empty-state">
              <PackageCheck size={36} />
              <h3>No deliveries assigned to you</h3>
              <p>When your agency assigns you a parcel it will appear here. Tap Refresh to check again.</p>
            </div>
          ) : (
            <>
              <DeliveryGroup title="Overdue" note="The booked time has passed. Deliver as soon as you can or tell your agency." rows={groups.overdue} today={today} tone="danger" />
              <DeliveryGroup title="Today" rows={groups.today} today={today} empty="Nothing booked for today." />
              <DeliveryGroup title="Coming up" rows={groups.later} today={today} />
              <DeliveryGroup title="No delivery time booked yet" note="The customer hasn't chosen a slot. You can still collect these parcels." rows={groups.noSlot} today={today} />
            </>
          )}
        </>
      )}
    </WorkerShell>
  );
}

function DeliveryGroup({ title, note, rows, today, empty, tone = "" }) {
  if (rows.length === 0 && !empty) return null;
  return (
    <section className={`worker-group ${tone}`} aria-label={title}>
      <h2>{title} <span>{rows.length}</span></h2>
      {note && rows.length > 0 && <p className="worker-group-note">{note}</p>}
      {rows.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="worker-list">
          {rows.map((r) => <DeliveryCard key={r.assignmentId} c={r.consignment} today={today} />)}
        </ul>
      )}
    </section>
  );
}

function DeliveryCard({ c, today }) {
  const slot = c.slot;
  return (
    <li>
      <Link to={`/worker/deliveries/${c.id}`} className={`worker-card status-${c.status.toLowerCase()}`}>
        <div className="worker-card-top">
          <span className="worker-time">
            <Clock size={18} />
            {slot ? (
              <>
                {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                {slot.date !== today && <small>{formatSlotDate(slot.date)}</small>}
              </>
            ) : (
              "No time booked"
            )}
          </span>
          <StatusBadge status={c.status} labels={STAFF_STATUS_LABELS} />
        </div>
        <strong className="worker-receiver">{c.receiverName}</strong>
        <span className="worker-address"><MapPin size={16} /> {c.receiverAddress}, {c.receiverPostalCode}</span>
        <span className="worker-card-foot">
          <code>{c.trackingNumber}</code>
          <span className="worker-open">Open <ChevronRight size={18} /></span>
        </span>
      </Link>
    </li>
  );
}
