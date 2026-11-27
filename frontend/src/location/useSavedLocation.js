import { createContext, useContext } from "react";

export const LocationContext = createContext(null);

// { location, saveLocation, clearLocation, pickerOpen, openPicker, closePicker }
export function useSavedLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error("useSavedLocation must be used inside <LocationProvider>");
  return context;
}
