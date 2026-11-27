// Address lookups through OpenStreetMap's public Nominatim service (no API key).
// Nominatim's usage policy allows at most one request per second, so every call
// goes through a small queue. Results are only suggestions for the customer;
// the backend still decides which PIN codes are serviceable.

const NOMINATIM = "https://nominatim.openstreetmap.org";
const MIN_GAP_MS = 1100;

let lastRequestAt = 0;
let queue = Promise.resolve();

function throttle() {
  const next = queue.then(async () => {
    const wait = lastRequestAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
  });
  queue = next.catch(() => {});
  return next;
}

async function nominatim(path, params, signal) {
  await throttle();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const url = `${NOMINATIM}${path}?${new URLSearchParams({ format: "jsonv2", addressdetails: "1", ...params })}`;
  let response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json", "Accept-Language": "en-IN,en" } });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Couldn't reach the map service. Check your connection.");
  }
  if (!response.ok) throw new Error("The map service is busy. Please try again in a moment.");
  return response.json();
}

const PIN_RE = /\b(\d{3})\s?(\d{3})\b/;

// Turn a Nominatim result into the shape the app stores.
function toPlace(result, fallback = {}) {
  const a = result?.address || {};
  const pinMatch = String(a.postcode || "").match(PIN_RE);
  const area = a.neighbourhood || a.suburb || a.quarter || a.hamlet || a.village || a.road || "";
  const city = a.city || a.town || a.city_district || a.county || a.state_district || "";
  const parts = [area, city].filter((part, i, all) => part && all.indexOf(part) === i);
  return {
    lat: Number(result?.lat ?? fallback.lat),
    lng: Number(result?.lon ?? fallback.lng),
    postalCode: pinMatch ? `${pinMatch[1]}${pinMatch[2]}` : fallback.postalCode || "",
    area,
    city,
    state: a.state || "",
    label: parts.join(", ") || result?.display_name?.split(",").slice(0, 2).join(",").trim() || "Selected location",
    inIndia: (a.country_code || "in") === "in",
  };
}

export async function reverseGeocode({ lat, lng }, { signal } = {}) {
  const result = await nominatim("/reverse", { lat: String(lat), lon: String(lng), zoom: "16" }, signal);
  if (result?.error) throw new Error("We couldn't find an address at that spot. Try moving the pin.");
  return toPlace(result, { lat, lng });
}

// Centre the map on a 6-digit Indian PIN code.
export async function lookupPostalCode(postalCode, { signal } = {}) {
  const results = await nominatim("/search", { postalcode: postalCode, countrycodes: "in", limit: "1" }, signal);
  if (!Array.isArray(results) || results.length === 0) return null;
  return { ...toPlace(results[0], { postalCode }), postalCode };
}
