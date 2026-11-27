import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import { useServiceability } from "../../location/useServiceability";

// "2 couriers deliver to 110001" — straight from the backend's service areas.
export default function ServiceabilityNote({ postalCode, compact = false }) {
  const { status, agencies, error } = useServiceability(postalCode);

  if (status === "idle") return null;
  if (status === "loading") {
    return (
      <p className={`service-note loading${compact ? " compact" : ""}`} role="status">
        <Loader2 size={16} className="spin" /> Checking couriers for {postalCode}…
      </p>
    );
  }
  if (status === "error") {
    return (
      <p className={`service-note unknown${compact ? " compact" : ""}`} role="status">
        <CircleAlert size={16} /> Couldn't check couriers right now. {compact ? "" : error}
      </p>
    );
  }
  if (agencies.length === 0) {
    return (
      <p className={`service-note none${compact ? " compact" : ""}`} role="status">
        <CircleAlert size={16} /> No SwiftSlot courier delivers to {postalCode} yet.
      </p>
    );
  }
  const names = agencies.map((a) => a.name).join(", ");
  return (
    <p className={`service-note ok${compact ? " compact" : ""}`} role="status">
      <CheckCircle2 size={16} />
      {agencies.length === 1 ? "1 courier delivers" : `${agencies.length} couriers deliver`} to {postalCode}
      {!compact && <span className="service-names"> · {names}</span>}
    </p>
  );
}
