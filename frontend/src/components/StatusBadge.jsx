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

export default function StatusBadge({ status }) {
  return <span className={`status-badge tone-${TONES[status] || "neutral"}`}>{statusLabel(status)}</span>;
}
