import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Crosshair, Loader2, MapPin, Search, X } from "lucide-react";
import { useSavedLocation } from "../../location/useSavedLocation";
import { lookupPostalCode, reverseGeocode } from "../../services/geocoding";
import ServiceabilityNote from "./ServiceabilityNote";

// Leaflet is only downloaded when the picker opens.
const MapPicker = lazy(() => import("./MapPicker"));

const PIN_RE = /^\d{6}$/;

const GEO_ERRORS = {
  1: "Location access is turned off for this site. You can type your PIN code or tap the map instead.",
  2: "Your device couldn't find your location. Try typing your PIN code or tapping the map.",
  3: "Finding your location took too long. Try again, or type your PIN code.",
};


// Nothing here is required: the customer can always skip.
export default function LocationPicker() {
  const { location, saveLocation, pickerOpen, closePicker } = useSavedLocation();
  const dialogRef = useRef(null);

  const [place, setPlace] = useState(location);
  const [pin, setPin] = useState(location?.postalCode || "");
  const [areaText, setAreaText] = useState("");
  const [busy, setBusy] = useState(""); // "" | "gps" | "pin" | "map"
  const [message, setMessage] = useState("");
  const lookupRef = useRef(null);

  // Open/close the native modal dialog (focus trap + Esc for free).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pickerOpen && !dialog.open) {
      setPlace(location);
      setPin(location?.postalCode || "");
      setAreaText("");
      setMessage("");
      dialog.showModal();
    } else if (!pickerOpen && dialog.open) {
      dialog.close();
    }
  }, [pickerOpen, location]);

  // Cancel any in-flight lookup when the dialog closes.
  useEffect(() => {
    if (!pickerOpen) lookupRef.current?.abort();
  }, [pickerOpen]);

  function startLookup(kind) {
    lookupRef.current?.abort();
    const controller = new AbortController();
    lookupRef.current = controller;
    setBusy(kind);
    setMessage("");
    return controller;
  }

  function finishLookup(controller) {
    if (lookupRef.current === controller) setBusy("");
  }

  const pickPoint = useCallback(async (point, source = "map") => {
    const controller = startLookup(source);
    // Show the pin immediately; the address fills in when the lookup returns.
    setPlace((prev) => ({ ...(prev || {}), ...point, label: "Finding address…", postalCode: "", source }));
    setPin("");
    try {
      const found = await reverseGeocode(point, { signal: controller.signal });
      if (controller.signal.aborted) return; // a newer lookup replaced this one
      if (!found.inIndia) {
        setPlace(null);
        setMessage("SwiftSlot delivers within India. Please choose a location in India.");
        return;
      }
      setPlace({ ...found, source });
      setPin(found.postalCode);
      if (!found.postalCode) setMessage("We couldn't read a PIN code for this spot. Please type it below.");
    } catch (error) {
      if (error.name === "AbortError" || controller.signal.aborted) return;
      setPlace({ ...point, label: "Pinned location", postalCode: "", source });
      setMessage(`${error.message} You can type your PIN code below.`);
    } finally {
      finishLookup(controller);
    }
  }, []);

  function useCurrentLocation() {
    if (!("geolocation" in navigator)) {
      setMessage("This browser can't share your location. Type your PIN code or tap the map instead.");
      return;
    }
    const controller = startLookup("gps");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (controller.signal.aborted) return;
        finishLookup(controller);
        pickPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }, "gps");
      },
      (err) => {
        if (controller.signal.aborted) return;
        finishLookup(controller);
        setMessage(GEO_ERRORS[err.code] || GEO_ERRORS[2]);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  }

  async function searchPin(e) {
    e.preventDefault();
    const value = pin.trim();
    if (!PIN_RE.test(value)) {
      setMessage("Please enter a 6-digit PIN code.");
      return;
    }
    const controller = startLookup("pin");
    try {
      const found = await lookupPostalCode(value, { signal: controller.signal });
      if (controller.signal.aborted) return; // a newer lookup replaced this one
      // The PIN is what matters for couriers; the map position is a bonus.
      setPlace(found ? { ...found, source: "manual" } : { label: `PIN ${value}`, postalCode: value, source: "manual" });
      if (!found) setMessage("We couldn't show this PIN code on the map, but you can still use it.");
    } catch (error) {
      if (error.name === "AbortError" || controller.signal.aborted) return;
      setPlace({ label: `PIN ${value}`, postalCode: value, source: "manual" });
      setMessage("We couldn't show this PIN code on the map, but you can still use it.");
    } finally {
      finishLookup(controller);
    }
  }

  // Typing a different PIN after a map pick keeps the pin but uses the typed code.
  const effectivePin = PIN_RE.test(pin.trim()) ? pin.trim() : place?.postalCode || "";
  const canConfirm = PIN_RE.test(effectivePin) && !busy;

  function confirm() {
    if (!canConfirm) return;
    const label = areaText.trim() || (place?.postalCode === effectivePin ? place.label : `PIN ${effectivePin}`);
    saveLocation({ ...(place || {}), label, postalCode: effectivePin, source: place?.source || "manual" });
    closePicker();
  }

  return (
    <dialog
      ref={dialogRef}
      className="location-dialog"
      aria-labelledby="location-title"
      onCancel={(e) => {
        e.preventDefault();
        closePicker();
      }}
    >
      <div className="location-dialog-inner">
        <header className="location-head">
          <div>
            <h2 id="location-title">Where are you?</h2>
            <p>We'll show couriers that deliver near you. This doesn't change any parcel's address.</p>
          </div>
          <button type="button" className="icon-button" onClick={closePicker} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <button type="button" className="gps-button" onClick={useCurrentLocation} disabled={busy === "gps"}>
          {busy === "gps" ? <Loader2 size={22} className="spin" /> : <Crosshair size={22} />}
          <span>
            <strong>{busy === "gps" ? "Finding your location…" : "Use my current location"}</strong>
            <small>Your browser will ask for permission first</small>
          </span>
        </button>

        <div className="divider"><span>or enter your PIN code</span></div>

        <form className="pin-search" onSubmit={searchPin} noValidate>
          <label className="visually-hidden" htmlFor="location-pin">PIN code</label>
          <div className="input-wrap">
            <MapPin size={19} />
            <input
              id="location-pin"
              value={pin}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              placeholder="6-digit PIN code"
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <button type="submit" className="secondary-button compact" disabled={busy === "pin"}>
            {busy === "pin" ? <Loader2 size={17} className="spin" /> : <Search size={17} />} Find
          </button>
        </form>

        {message && <div className="form-info" role="status">{message}</div>}

        <p className="map-hint">Or tap the map / drag the pin to your area</p>
        <div className="map-frame">
          {pickerOpen && (
            <Suspense fallback={<div className="map-loading"><Loader2 size={20} className="spin" /> Loading map…</div>}>
              <MapPicker point={place} onPick={pickPoint} />
            </Suspense>
          )}
          {busy === "map" && <span className="map-busy"><Loader2 size={15} className="spin" /> Finding address…</span>}
        </div>

        {PIN_RE.test(effectivePin) && (
          <div className="chosen-place">
            <MapPin size={20} />
            <div>
              <strong>{place?.postalCode === effectivePin ? place.label : `PIN ${effectivePin}`}</strong>
              <small>
                {[place?.postalCode === effectivePin ? place?.state : "", `PIN ${effectivePin}`].filter(Boolean).join(" · ")}
              </small>
              <ServiceabilityNote postalCode={effectivePin} />
            </div>
          </div>
        )}

        {PIN_RE.test(effectivePin) && (
          <>
            <label className="input-label" htmlFor="location-area">Area or landmark (optional)</label>
            <div className="input-wrap">
              <input
                id="location-area"
                value={areaText}
                placeholder="e.g. Near City Hospital, Sector 5"
                onChange={(e) => setAreaText(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="location-actions">
          <button type="button" className="ghost-button" onClick={closePicker}>
            {location ? "Cancel" : "Skip for now"}
          </button>
          <button type="button" className="primary-button" onClick={confirm} disabled={!canConfirm}>
            Use this location
          </button>
        </div>
      </div>
    </dialog>
  );
}
