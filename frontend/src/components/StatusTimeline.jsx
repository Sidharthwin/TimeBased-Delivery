import { Check } from "lucide-react";
import { DELIVERY_STEPS, formatDateTime, historyLabel, statusLabel, stepIndex } from "../utils/format";

// Progress across the normal delivery steps, followed by the recorded history.
export default function StatusTimeline({ status, history = [] }) {
  // Furthest step reached, from the current status or any earlier history entry
  // (a failed attempt keeps the steps it had already passed).
  const lastReached = Math.max(stepIndex(status), ...history.map((h) => stepIndex(h.toStatus)));
  const currentIndex = stepIndex(status);
  const offTrack = status === "CANCELLED" || status === "FAILED_DELIVERY";

  return (
    <div className="timeline">
      <ol className={`progress-steps${offTrack ? " off-track" : ""}`}>
        {DELIVERY_STEPS.map((step, i) => {
          const done = i <= lastReached;
          const current = i === currentIndex;
          return (
            <li key={step} className={`${done ? "done" : ""}${current ? " current" : ""}`} aria-current={current ? "step" : undefined}>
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
              <strong>{historyLabel(event.toStatus)}</strong>
              <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
