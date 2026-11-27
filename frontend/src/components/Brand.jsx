import { Link } from "react-router-dom";
import { Package } from "lucide-react";

// SwiftSlot logo + wordmark. `tone="light"` is for dark (forest) backgrounds.
export default function Brand({ to = "/", tone = "dark" }) {
  return (
    <Link className={`brand brand-${tone}`} to={to} aria-label="SwiftSlot home">
      <span className="brand-icon" aria-hidden="true"><Package size={22} strokeWidth={2.2} /></span>
      <span className="brand-word">Swift<span>Slot</span></span>
    </Link>
  );
}
