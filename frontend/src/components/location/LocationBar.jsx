import { MapPin, PencilLine } from "lucide-react";
import { useSavedLocation } from "../../location/useSavedLocation";
import ServiceabilityNote from "./ServiceabilityNote";

// Strip under the section tabs: the customer's chosen location and a Change button.
export default function LocationBar() {
  const { location, openPicker } = useSavedLocation();

  return (
    <div className="location-bar">
      <div className="location-bar-inner">
        <span className="location-bar-icon"><MapPin size={19} /></span>
        {location ? (
          <div className="location-bar-text">
            <small>Your location</small>
            <strong>{location.label}{location.label.includes(location.postalCode) ? "" : ` · ${location.postalCode}`}</strong>
          </div>
        ) : (
          <div className="location-bar-text">
            <small>Your location</small>
            <strong>Not set yet</strong>
          </div>
        )}
        {location && <ServiceabilityNote postalCode={location.postalCode} compact />}
        <button type="button" className="location-change" onClick={openPicker}>
          <PencilLine size={16} /> {location ? "Change" : "Set location"}
        </button>
      </div>
    </div>
  );
}
