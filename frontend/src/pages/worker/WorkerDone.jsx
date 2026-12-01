import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import WorkerShell from "./WorkerShell";
import { useApiData } from "../../hooks/useApiData";
import { workerApi } from "../../services/api";
import { addDays, formatSlotDate, parseDateOnly, toDateInput } from "../../utils/format";
import { localToday } from "./workerFlow";

const timeOf = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

// What the worker recorded on a given day (delivered parcels leave "My deliveries").
export default function WorkerDone() {
  const today = localToday();
  const [params, setParams] = useSearchParams();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") && params.get("date") <= today ? params.get("date") : today;
  const { data, loading, error, reload } = useApiData(() => workerApi.listAttempts({ date }), { key: date, initial: [] });
  const delivered = data.filter((a) => a.status === "SUCCESSFUL").length;
  const shift = (days) => {
    const next = toDateInput(addDays(parseDateOnly(date), days));
    setParams(next === today ? {} : { date: next }, { replace: true });
  };

  return (
    <WorkerShell title="Done" subtitle="Deliveries you completed or attempted.">
      <div className="worker-day-picker">
        <button type="button" className="secondary-button compact" onClick={() => shift(-1)} aria-label="Previous day"><ChevronLeft size={20} /></button>
        <strong>{date === today ? "Today" : formatSlotDate(date, { weekday: "long", day: "numeric", month: "long" })}</strong>
        <button type="button" className="secondary-button compact" onClick={() => shift(1)} disabled={date >= today} aria-label="Next day"><ChevronRight size={20} /></button>
      </div>

      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load your work. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : loading ? (
        <p className="muted">Loading…</p>
      ) : data.length === 0 ? (
        <div className="panel"><p className="muted">No deliveries recorded on this day.</p></div>
      ) : (
        <>
          <p className="worker-summary-line">
            <strong>{delivered}</strong> delivered · <strong>{data.length - delivered}</strong> not delivered
          </p>
          <ul className="worker-list">
            {data.map((a) => (
              <li key={a.id} className={`worker-done ${a.status === "SUCCESSFUL" ? "ok" : "failed"}`}>
                <div className="worker-card-top">
                  <span className={`status-badge ${a.status === "SUCCESSFUL" ? "tone-success" : "tone-danger"}`}>{a.status === "SUCCESSFUL" ? "Delivered" : "Not delivered"}</span>
                  <span className="muted">{timeOf(a.attemptedAt)}</span>
                </div>
                <strong className="worker-receiver">{a.consignment.receiverName} · {a.consignment.receiverPostalCode}</strong>
                {(a.failureReason || a.notes) && <p className="worker-done-note">{[a.failureReason, a.notes].filter(Boolean).join(" — ")}</p>}
                <code>{a.consignment.trackingNumber}</code>
              </li>
            ))}
          </ul>
        </>
      )}
    </WorkerShell>
  );
}
