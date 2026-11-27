import { useEffect, useState } from "react";
import { customerApi } from "../services/api";

const PIN_RE = /^\d{6}$/;

// Which courier agencies serve this PIN code (GET /api/agencies/serving).
// status: "idle" | "loading" | "ready" | "error"
export function useServiceability(postalCode) {
  const valid = PIN_RE.test(postalCode || "");
  const [result, setResult] = useState({ pin: null, status: "idle", agencies: [], error: "" });

  useEffect(() => {
    if (!valid) return undefined;
    let cancelled = false;
    customerApi
      .servingAgencies([postalCode])
      .then((res) => !cancelled && setResult({ pin: postalCode, status: "ready", agencies: res.data || [], error: "" }))
      .catch((err) => !cancelled && setResult({ pin: postalCode, status: "error", agencies: [], error: err.message }));
    return () => {
      cancelled = true;
    };
  }, [postalCode, valid]);

  if (!valid) return { status: "idle", agencies: [], error: "" };
  // A result for an older PIN is stale: report loading until the new one lands.
  if (result.pin !== postalCode) return { status: "loading", agencies: [], error: "" };
  return result;
}
