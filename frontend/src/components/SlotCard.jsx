import { Clock } from "lucide-react";
import { formatTime } from "../utils/format";

// One selectable delivery window with its remaining capacity.
export default function SlotCard({ slot, selected, current, disabled, onSelect }) {
  const fewLeft = slot.remaining <= Math.max(1, Math.ceil(slot.capacity * 0.2));

  return (
    <button
      type="button"
      className={`slot-card${selected ? " selected" : ""}${current ? " current" : ""}`}
      onClick={() => onSelect(slot)}
      disabled={disabled}
      aria-pressed={selected}
    >
      <span className="slot-time">
        <Clock size={15} />
        {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
      </span>
      <span className={`slot-capacity${fewLeft ? " low" : ""}`}>
        {current ? "Your current slot" : `${slot.remaining} of ${slot.capacity} left`}
      </span>
    </button>
  );
}
