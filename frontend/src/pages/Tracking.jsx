import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarClock, Search } from "lucide-react";
import CustomerShell from "./customer/CustomerShell";
import StatusBadge from "../components/StatusBadge";
import StatusTimeline from "../components/StatusTimeline";
import { trackingApi } from "../services/api";
import { formatSlot } from "../utils/format";

const TRACKING_RE = /^CDM-[A-F0-9]{24}$/;

// Look up any parcel by tracking number (public endpoint, no personal data).
export default function Tracking() {
  const [params, setParams] = useSearchParams();
  const number = params.get("number") || "";
  const [input, setInput] = useState(number);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!number) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    setResult(null);
    trackingApi
      .track(number)
      .then((res) => !cancelled && setResult(res.data))
      .catch((err) => !cancelled && setError(err.status === 404 ? "No parcel found with that tracking number." : err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [number]);

  function handleSubmit(e) {
    e.preventDefault();
    const value = input.trim().toUpperCase();
    if (!TRACKING_RE.test(value)) {
      setError("Tracking numbers look like CDM- followed by 24 letters and digits.");
      setResult(null);
      return;
    }
    setInput(value);
    setParams({ number: value });
  }

  return (
    <CustomerShell title="Track a parcel" subtitle="Enter a tracking number to see its status and delivery slot.">
      <form className="panel track-form" onSubmit={handleSubmit} noValidate>
        <label className="input-label" htmlFor="tracking-number">Tracking number</label>
        <div className="track-row">
          <div className="input-wrap">
            <Search size={16} />
            <input
              id="tracking-number"
              value={input}
              placeholder="CDM-XXXXXXXXXXXXXXXXXXXXXXXX"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>
          <button type="submit" className="primary-button compact" disabled={loading}>
            {loading ? "Searching…" : "Track"}
          </button>
        </div>
        {error && <div className="form-error spaced" role="alert">{error}</div>}
      </form>

      {result && (
        <section className="panel">
          <div className="panel-header">
            <h2><code>{result.trackingNumber}</code></h2>
            <StatusBadge status={result.status} />
          </div>
          <p className="muted">Handled by {result.agency?.name}</p>
          <div className="booked-slot inline">
            <CalendarClock size={16} />
            {result.deliverySlot ? (
              <span>
                {result.deliverySlot.status === "COMPLETED" ? "Delivered in slot " : "Delivery slot "}
                <strong>{formatSlot(result.deliverySlot)}</strong>
              </span>
            ) : (
              <span className="muted">No delivery slot booked yet</span>
            )}
          </div>
          <StatusTimeline status={result.status} history={result.statusHistory} />
        </section>
      )}
    </CustomerShell>
  );
}
