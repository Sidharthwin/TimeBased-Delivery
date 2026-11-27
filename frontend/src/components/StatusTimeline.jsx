import { Check } from "lucide-react";
import { DELIVERY_STEPS, formatDateTime, statusLabel } from "../utils/format";

// Progress across the normal delivery steps, followed by the recorded history.
export default function StatusTimeline({ status, history = [] }) {
  const reached = new Set(history.map((h) => h.toStatus));
  reached.add(status);
  const currentIndex = DELIVERY_STEPS.indexOf(status);
  const lastReached = Math.max(currentIndex, ...DELIVERY_STEPS.map((s, i) => (reached.has(s) ? i : -1)));
  const offTrack = status === "CANCELLED" || status === "FAILED_DELIVERY";

  return (
    <div className="timeline">
      <ol className={`progress-steps${offTrack ? " off-track" : ""}`}>
        {DELIVERY_STEPS.map((step, i) => {
          const done = i <= lastReached;
          const current = step === status;
          return (
            <li key={step} className={`${done ? "done" : ""}${current ? " current" : ""}`}>
              <span className="step-dot">{done && <Check size={12} />}</span>
              <span className="step-label">{statusLabel(step)}</span>
            </li>
          );
        })}
      </ol>

      {offTrack && (
        <p className={`timeline-alert ${status === "CANCELLED" ? "muted-alert" : ""}`}>
          {status === "CANCELLED"
            ? "This parcel was cancelled."
            : "The last delivery attempt failed. The courier will try again."}
        </p>
      )}

      {history.length > 0 && (
        <ul className="history-list">
          {[...history].reverse().map((event, i) => (
            <li key={`${event.toStatus}-${event.createdAt}-${i}`}>
              <strong>{statusLabel(event.toStatus)}</strong>
              <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
