import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, ClipboardList, History, Package, RefreshCw, UserRound } from "lucide-react";
import AgencyShell from "./AgencyShell";
import StatusBadge from "../../components/StatusBadge";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { formatDateTime, formatSlotDate, formatTime } from "../../utils/format";
import { AGENCY_NEXT_STATUS, AGENCY_STATUS_LABELS, canCancel } from "./agencyContext";

export default function AgencyConsignmentDetail() {
  const { id } = useParams();
  const parcel = useApiData(() => agencyApi.getConsignment(id), { key: id });
  const team = useApiData(() => agencyApi.listEmployees(), { initial: [] });
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const c = parcel.data;

  async function run(label, action, success) {
    setBusy(label);
    setNotice({ type: "", text: "" });
    try {
      await action();
      setNotice({ type: "success", text: success });
      parcel.reload({ quiet: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy("");
      setConfirmCancel(false);
    }
  }

  const back = <Link to="/agency/consignments" className="back-link"><ArrowLeft size={16} /> All consignments</Link>;

  if (parcel.loading) return <AgencyShell>{back}<p className="muted">Loading parcel…</p></AgencyShell>;
  if (parcel.error || !c) {
    return (
      <AgencyShell>
        {back}
        <div className="panel load-error" role="alert">
          <p>We couldn't load this parcel. {parcel.error}</p>
          <button type="button" className="secondary-button compact" onClick={() => parcel.reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      </AgencyShell>
    );
  }

  const next = AGENCY_NEXT_STATUS[c.status] || [];
  const workers = team.data.filter((m) => m.role === "DELIVERY_WORKER" && m.isActive);
  const open = c.status !== "DELIVERED" && c.status !== "CANCELLED";

  return (
    <AgencyShell>
      {back}
      <header className="dashboard-header">
        <div>
          <h1 className="parcel-title"><code>{c.trackingNumber}</code> <StatusBadge status={c.status} labels={AGENCY_STATUS_LABELS} /></h1>
          <p>Booked {formatDateTime(c.createdAt)}{c.customer?.name ? ` by ${c.customer.name}` : ""}</p>
        </div>
      </header>

      {notice.text && (
        <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>
      )}

      <div className="agency-detail-grid">
        <section className="panel" aria-labelledby="actions-title">
          <div className="panel-header"><h2 id="actions-title"><Package size={19} /> Update status</h2></div>
          {next.length === 0 && !canCancel(c.status) ? (
            <p className="muted">
              {c.status === "OUT_FOR_DELIVERY"
                ? "This parcel is with the delivery worker. They record whether it was delivered."
                : "No further changes are possible for this parcel."}
            </p>
          ) : (
            <div className="action-row">
              {next.map((n) => (
                <button
                  key={n.status}
                  type="button"
                  className="primary-button compact"
                  disabled={!!busy}
                  onClick={() => run(n.status, () => agencyApi.updateStatus(c.id, n.status), `Status changed to “${AGENCY_STATUS_LABELS[n.status]}”.`)}
                >
                  {busy === n.status ? "Saving…" : n.label}
                </button>
              ))}
              {canCancel(c.status) && (
                <button type="button" className="danger-button compact" disabled={!!busy} onClick={() => setConfirmCancel(true)}>
                  Cancel parcel
                </button>
              )}
            </div>
          )}
          <p className="input-hint">Delivered and failed deliveries are recorded by the assigned worker.</p>
        </section>

        <section className="panel" aria-labelledby="worker-title">
          <div className="panel-header"><h2 id="worker-title"><UserRound size={19} /> Delivery worker</h2></div>
          <p className="assigned-now">
            {c.activeAssignment
              ? <>Assigned to <strong>{c.activeAssignment.employee.name}</strong> since {formatDateTime(c.activeAssignment.assignedAt)}</>
              : "Not assigned to anyone yet."}
          </p>
          {open && (
            team.error ? (
              <p className="muted">Couldn't load your team. {team.error}</p>
            ) : workers.length === 0 && !team.loading ? (
              <p className="muted">There are no active delivery workers. <Link to="/agency/workers" className="text-link">Manage team</Link></p>
            ) : (
              <AssignForm
                key={c.activeAssignment?.employee.id || "none"}
                workers={workers}
                current={c.activeAssignment?.employee.id}
                busy={busy === "assign"}
                disabled={!!busy || team.loading}
                onAssign={(employeeId) => run("assign", () => agencyApi.assignWorker(c.id, employeeId), "Worker assigned.")}
              />
            )
          )}
        </section>

        <section className="panel" aria-labelledby="slot-title">
          <div className="panel-header"><h2 id="slot-title"><CalendarClock size={19} /> Delivery slot</h2></div>
          {c.activeBooking ? (
            <p className="slot-line">
              <strong>{formatSlotDate(c.activeBooking.slot.date, { weekday: "long", day: "numeric", month: "long" })}</strong>
              <span>{formatTime(c.activeBooking.slot.startTime)} – {formatTime(c.activeBooking.slot.endTime)}</span>
              <small>Booking {c.activeBooking.status === "COMPLETED" ? "completed" : "confirmed"} · booked {formatDateTime(c.activeBooking.bookedAt)}</small>
            </p>
          ) : (
            <p className="muted">The customer hasn't chosen a delivery slot yet.</p>
          )}
        </section>

        <section className="panel" aria-labelledby="people-title">
          <div className="panel-header"><h2 id="people-title"><Package size={19} /> Parcel details</h2></div>
          <dl className="detail-list">
            <div><dt>Sender</dt><dd>{c.senderName} · {c.senderPhone}<small>{c.senderAddress}, {c.senderPostalCode}</small></dd></div>
            <div><dt>Receiver</dt><dd>{c.receiverName} · {c.receiverPhone}<small>{c.receiverAddress}, {c.receiverPostalCode}</small></dd></div>
            <div><dt>Package</dt><dd>{c.packageDescription}<small>{Number(c.packageWeight)} kg</small></dd></div>
            {c.customer && <div><dt>Customer account</dt><dd>{c.customer.name || "—"}<small>{c.customer.email}</small></dd></div>}
          </dl>
        </section>

        <section className="panel" aria-labelledby="history-title">
          <div className="panel-header"><h2 id="history-title"><History size={19} /> Status history</h2></div>
          <ol className="event-list">
            {(c.statusHistory || []).slice().reverse().map((h, i) => (
              <li key={i}>
                <StatusBadge status={h.toStatus} labels={AGENCY_STATUS_LABELS} />
                <span>{formatDateTime(h.createdAt)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="panel" aria-labelledby="attempts-title">
          <div className="panel-header"><h2 id="attempts-title"><ClipboardList size={19} /> Delivery attempts</h2></div>
          {(c.deliveryAttempts || []).length === 0 ? (
            <p className="muted">No delivery attempts yet.</p>
          ) : (
            <ol className="event-list">
              {c.deliveryAttempts.map((a) => (
                <li key={a.id}>
                  <span className={`status-badge ${a.status === "SUCCESSFUL" ? "tone-success" : "tone-danger"}`}>
                    {a.status === "SUCCESSFUL" ? "Delivered" : "Failed"}
                  </span>
                  <span>
                    {formatDateTime(a.attemptedAt)} · {a.worker?.name}
                    {(a.failureReason || a.notes) && <small>{[a.failureReason, a.notes].filter(Boolean).join(" — ")}</small>}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this parcel?"
        confirmLabel="Yes, cancel parcel"
        busy={busy === "CANCELLED"}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={() => run("CANCELLED", () => agencyApi.updateStatus(c.id, "CANCELLED"), "Parcel cancelled.")}
      >
        <p>
          The customer's delivery slot is released and any worker assignment ends. The parcel and its
          history are kept. This can't be undone.
        </p>
      </ConfirmDialog>
    </AgencyShell>
  );
}

function AssignForm({ workers, current, busy, disabled, onAssign }) {
  const [choice, setChoice] = useState(current || "");
  return (
    <form
      className="assign-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (choice && choice !== current) onAssign(choice);
      }}
    >
      <label className="input-label" htmlFor="assign-worker">{current ? "Reassign to" : "Assign to"}</label>
      <div className="assign-row">
        <div className="input-wrap select-wrap">
          <select id="assign-worker" value={choice} onChange={(e) => setChoice(e.target.value)} disabled={disabled}>
            <option value="">Choose a worker…</option>
            {workers.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name || m.user.email}</option>)}
          </select>
        </div>
        <button type="submit" className="primary-button compact" disabled={disabled || !choice || choice === current}>
          {busy ? "Saving…" : current ? "Reassign" : "Assign"}
        </button>
      </div>
    </form>
  );
}
