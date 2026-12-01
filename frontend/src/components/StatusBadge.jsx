import { statusLabel } from "../utils/format";

const TONES = {
  CREATED: "neutral",
  CONFIRMED: "info",
  PICKED_UP: "info",
  IN_TRANSIT: "info",
  OUT_FOR_DELIVERY: "warning",
  DELIVERED: "success",
  CANCELLED: "muted",
  FAILED_DELIVERY: "danger",
};

// `labels` overrides the customer-facing wording (the agency console passes its own).
export default function StatusBadge({ status, labels }) {
  return <span className={`status-badge tone-${TONES[status] || "neutral"}`}>{labels?.[status] || statusLabel(status)}</span>;
}
