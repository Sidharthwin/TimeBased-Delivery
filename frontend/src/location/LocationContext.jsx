import { useCallback, useMemo, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { LocationContext } from "./useSavedLocation";

// The customer's chosen "around here" location (like a delivery app's header
// location). There is no backend field for it, so it lives in this browser,
// per signed-in user. It is never used as a sender or receiver address unless
// the customer explicitly copies it into the booking form.

const keyFor = (userId) => `swiftslot.location.${userId}`;
const PROMPT_KEY = "swiftslot.location.prompted";

function readSaved(userId) {
  if (!userId) return null;
  try {
    const raw = window.localStorage.getItem(keyFor(userId));
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && /^\d{6}$/.test(parsed.postalCode) ? parsed : null;
  } catch {
    return null;
  }
}

function alreadyPrompted() {
  try {
    return window.sessionStorage.getItem(PROMPT_KEY) === "1";
  } catch {
    return false;
  }
}

function markPrompted() {
  try {
    window.sessionStorage.setItem(PROMPT_KEY, "1");
  } catch {
    // ignore: the prompt may show again on the next visit
  }
}

export function LocationProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [saved, setSaved] = useState(() => ({ userId, location: readSaved(userId) }));
  // Ask once per browser session when nothing is saved yet. Never blocks the app.
  const [pickerOpen, setPickerOpen] = useState(() => !readSaved(userId) && !alreadyPrompted());

  // Re-read if a different user signs in without a page reload.
  const location = saved.userId === userId ? saved.location : readSaved(userId);

  const saveLocation = useCallback(
    (place) => {
      const value = {
        label: place.label,
        area: place.area || "",
        city: place.city || "",
        state: place.state || "",
        postalCode: place.postalCode,
        lat: Number.isFinite(place.lat) ? place.lat : null,
        lng: Number.isFinite(place.lng) ? place.lng : null,
        source: place.source,
        updatedAt: new Date().toISOString(),
      };
      try {
        window.localStorage.setItem(keyFor(userId), JSON.stringify(value));
      } catch {
        // storage blocked: keep it for this page view only
      }
      setSaved({ userId, location: value });
    },
    [userId]
  );

  const clearLocation = useCallback(() => {
    try {
      window.localStorage.removeItem(keyFor(userId));
    } catch {
      // ignore
    }
    setSaved({ userId, location: null });
  }, [userId]);

  const openPicker = useCallback(() => setPickerOpen(true), []);
  const closePicker = useCallback(() => {
    markPrompted();
    setPickerOpen(false);
  }, []);

  const value = useMemo(
    () => ({ location, saveLocation, clearLocation, pickerOpen, openPicker, closePicker }),
    [location, saveLocation, clearLocation, pickerOpen, openPicker, closePicker]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}
