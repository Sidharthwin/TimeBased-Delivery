import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, Clock, Hourglass, MapPin, Navigation, Package, Phone, RefreshCw, XCircle,
} from "lucide-react";
import WorkerShell from "./WorkerShell";
import StatusBadge from "../../components/StatusBadge";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useApiData } from "../../hooks/useApiData";
import { workerApi } from "../../services/api";
import { STAFF_STATUS_LABELS, formatDateTime, formatSlotDate, formatTime } from "../../utils/format";
import { FAILURE_REASONS, NEXT_STEP, canAttempt, localToday, mapsLink, telLink } from "./workerFlow";

export default function WorkerDelivery() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: c, loading, error, reload } = useApiData(() => workerApi.getDelivery(id), { key: id });
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [confirmDelivered, setConfirmDelivered] = useState(false);
  const [deliveredNote, setDeliveredNote] = useState("");
  const [failOpen, setFailOpen] = useState(false);

  const back = <Link to="/worker" className="back-link"><ArrowLeft size={16} /> My deliveries</Link>;

  if (loading) return <WorkerShell>{back}<p className="muted">Loading…</p></WorkerShell>;
  if (error || !c) {
    return (
      <WorkerShell>
        {back}
        <div className="panel load-error" role="alert">
          <p>{/not found/i.test(error) ? "This parcel is no longer assigned to you." : `We couldn't load this delivery. ${error}`}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      </WorkerShell>
    );
  }

  const step = NEXT_STEP[c.status];
  const today = localToday();

  async function moveTo(status, label) {
    setBusy(status);
    setNotice({ type: "", text: "" });
    try {
      await workerApi.updateStatus(c.id, status);
      setNotice({ type: "success", text: `Saved: ${label}.` });
      reload({ quiet: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy("");
    }
  }

  async function markDelivered() {
    setBusy("SUCCESSFUL");
    try {
      await workerApi.recordAttempt(c.id, { status: "SUCCESSFUL", notes: deliveredNote.trim() || undefined });
      navigate("/worker", { replace: true, state: { flash: `Delivered to ${c.receiverName}. Well done!` } });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      setConfirmDelivered(false);
      setBusy("");
    }
  }

  return (
    <WorkerShell>
      {back}

      <section className="worker-hero">
        <div className="worker-hero-top">
          <StatusBadge status={c.status} labels={STAFF_STATUS_LABELS} />
          <code>{c.trackingNumber}</code>
        </div>
        <p className="worker-hero-time">
          <Clock size={22} />
          {c.slot ? (
            <span>
              {formatTime(c.slot.startTime)} – {formatTime(c.slot.endTime)}
              <small>{c.slot.date === today ? "Today" : formatSlotDate(c.slot.date, { weekday: "long", day: "numeric", month: "long" })}</small>
            </span>
          ) : (
            <span>No delivery time booked yet</span>
          )}
        </p>
      </section>

      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}

      {/* The one thing to do next */}
      <section className="panel worker-action" aria-label="Next step">
        {c.status === "CREATED" ? (
          <p className="worker-wait"><Hourglass size={20} /> Waiting for your agency to confirm this parcel. You can't collect it yet.</p>
        ) : step ? (
          <>
            <button type="button" className="primary-button worker-big" disabled={!!busy} onClick={() => moveTo(step.status, step.label)}>
              {busy === step.status ? "Saving…" : step.label}
            </button>
            <p className="input-hint">{step.hint}</p>
          </>
        ) : canAttempt(c.status) ? (
          <>
            {c.status === "FAILED_DELIVERY" && <p className="worker-retry">The last attempt failed. You can try again now.</p>}
            <div className="worker-outcome">
              <button type="button" className="primary-button worker-big success" disabled={!!busy} onClick={() => setConfirmDelivered(true)}>
                <CheckCircle2 size={22} /> Delivered
              </button>
              <button type="button" className="danger-button worker-big" disabled={!!busy} onClick={() => setFailOpen((o) => !o)} aria-expanded={failOpen}>
                <XCircle size={22} /> Couldn't deliver
              </button>
            </div>
            {failOpen && (
              <FailureForm
                busy={busy === "FAILED"}
                onCancel={() => setFailOpen(false)}
                onSubmit={async (failureReason, notes) => {
                  setBusy("FAILED");
                  setNotice({ type: "", text: "" });
                  try {
                    await workerApi.recordAttempt(c.id, { status: "FAILED", failureReason, notes: notes || undefined });
                    setFailOpen(false);
                    setNotice({ type: "success", text: "Failed attempt recorded. Your agency can see it." });
                    reload({ quiet: true });
                  } catch (err) {
                    setNotice({ type: "error", text: err.message });
                  } finally {
                    setBusy("");
                  }
                }}
              />
            )}
          </>
        ) : (
          <p className="muted">No action needed for this parcel.</p>
        )}
      </section>

      <section className="panel worker-person" aria-labelledby="to-title">
        <h2 id="to-title">Deliver to</h2>
        <strong>{c.receiverName}</strong>
        <p><MapPin size={17} /> {c.receiverAddress}, {c.receiverPostalCode}</p>
        <div className="worker-contact">
          <a className="secondary-button worker-mid" href={telLink(c.receiverPhone)}><Phone size={19} /> Call {c.receiverPhone}</a>
          <a className="secondary-button worker-mid" href={mapsLink(c.receiverAddress, c.receiverPostalCode)} target="_blank" rel="noopener noreferrer">
            <Navigation size={19} /> Open in Maps
          </a>
        </div>
      </section>

      <section className="panel worker-person" aria-labelledby="from-title">
        <h2 id="from-title">Collect from</h2>
        <strong>{c.senderName}</strong>
        <p><MapPin size={17} /> {c.senderAddress}, {c.senderPostalCode}</p>
        <div className="worker-contact">
          <a className="secondary-button worker-mid" href={telLink(c.senderPhone)}><Phone size={19} /> Call {c.senderPhone}</a>
          <a className="secondary-button worker-mid" href={mapsLink(c.senderAddress, c.senderPostalCode)} target="_blank" rel="noopener noreferrer">
            <Navigation size={19} /> Open in Maps
          </a>
        </div>
      </section>

      <section className="panel worker-person" aria-labelledby="pkg-title">
        <h2 id="pkg-title"><Package size={18} /> Parcel</h2>
        <p>{c.packageDescription} · {Number(c.packageWeight)} kg</p>
      </section>

      {c.deliveryAttempts?.length > 0 && (
        <section className="panel" aria-labelledby="att-title">
          <h2 id="att-title" className="worker-h2">Earlier attempts</h2>
          <ol className="event-list">
            {c.deliveryAttempts.slice().reverse().map((a, i) => (
              <li key={i}>
                <span className={`status-badge ${a.status === "SUCCESSFUL" ? "tone-success" : "tone-danger"}`}>{a.status === "SUCCESSFUL" ? "Delivered" : "Failed"}</span>
                <span>{formatDateTime(a.attemptedAt)}{a.failureReason && <small>{[a.failureReason, a.notes].filter(Boolean).join(" — ")}</small>}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <ConfirmDialog
        open={confirmDelivered}
        title={`Delivered to ${c.receiverName}?`}
        confirmLabel="Yes, delivered"
        tone="primary"
        busy={busy === "SUCCESSFUL"}
        onCancel={() => setConfirmDelivered(false)}
        onConfirm={markDelivered}
      >
        <p>Only confirm once the parcel is in the receiver's hands. This completes the delivery and can't be undone.</p>
        <label className="input-label" htmlFor="delivered-note">Note (optional)</label>
        <div className="input-wrap">
          <input id="delivered-note" value={deliveredNote} maxLength={200} placeholder="e.g. Handed to security guard" onChange={(e) => setDeliveredNote(e.target.value)} />
        </div>
      </ConfirmDialog>
    </WorkerShell>
  );
}

function FailureForm({ busy, onSubmit, onCancel }) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="worker-fail-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!reason) return setError("Choose what happened.");
        if (reason === "Other" && !notes.trim()) return setError("Please describe what happened.");
        setError("");
        onSubmit(reason === "Other" ? notes.trim() : reason, reason === "Other" ? "" : notes.trim());
      }}
    >
      <fieldset>
        <legend>What happened?</legend>
        {FAILURE_REASONS.map((r) => (
          <label key={r} className={`worker-reason${reason === r ? " selected" : ""}`}>
            <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => { setReason(r); setError(""); }} />
            {r}
          </label>
        ))}
      </fieldset>
      <label className="input-label" htmlFor="fail-notes">{reason === "Other" ? "Describe what happened" : "Extra details (optional)"}</label>
      <textarea id="fail-notes" className="worker-notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="worker-outcome">
        <button type="submit" className="danger-button worker-big" disabled={busy}>{busy ? "Saving…" : "Record failed attempt"}</button>
        <button type="button" className="secondary-button worker-big" onClick={onCancel} disabled={busy}>Back</button>
      </div>
    </form>
  );
}
