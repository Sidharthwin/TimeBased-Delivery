import { useState } from "react";
import { MapPinned, Plus, RefreshCw } from "lucide-react";
import AgencyShell from "./AgencyShell";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";

// PIN codes this agency delivers to. Customers only see the agency when both
// the pickup and delivery PIN codes are listed here.
export default function AgencyServiceAreas() {
  const areas = useApiData(() => agencyApi.listServiceAreas(), { initial: [] });
  const [form, setForm] = useState({ postalCode: "", name: "", city: "", state: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: field === "postalCode" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!/^[1-9]\d{5}$/.test(form.postalCode)) return setError("Enter a valid 6-digit PIN code.");
    if (!form.name.trim() || !form.city.trim() || !form.state.trim()) return setError("Enter the area name, city and state.");
    setBusy(true);
    try {
      await agencyApi.createServiceArea({ ...form, name: form.name.trim(), city: form.city.trim(), state: form.state.trim() });
      setSuccess(`${form.postalCode} added. Customers sending to or from it can now choose your agency.`);
      setForm((f) => ({ ...f, postalCode: "", name: "" }));
      areas.reload({ quiet: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const shown = areas.data.filter((a) => !filter || a.postalCode.startsWith(filter) || `${a.name} ${a.city}`.toLowerCase().includes(filter.toLowerCase()));

  return (
    <AgencyShell title="Service areas" subtitle="PIN codes you pick up from and deliver to.">
      <div className="slots-layout">
        <section className="panel" aria-labelledby="areas-title">
          <div className="panel-header">
            <h2 id="areas-title"><MapPinned size={19} /> {areas.loading ? "PIN codes" : `${areas.data.length} PIN ${areas.data.length === 1 ? "code" : "codes"}`}</h2>
            {areas.data.length > 8 && (
              <div className="input-wrap search-box compact-search">
                <label className="visually-hidden" htmlFor="area-filter">Filter PIN codes</label>
                <input id="area-filter" placeholder="Filter" value={filter} onChange={(e) => setFilter(e.target.value)} />
              </div>
            )}
          </div>
          {areas.error ? (
            <div className="load-error" role="alert">
              <p>We couldn't load your service areas. {areas.error}</p>
              <button type="button" className="secondary-button compact" onClick={() => areas.reload()}><RefreshCw size={16} /> Try again</button>
            </div>
          ) : areas.loading ? (
            <p className="muted">Loading…</p>
          ) : areas.data.length === 0 ? (
            <p className="muted">No PIN codes yet, so customers can't choose your agency. Add the areas you serve.</p>
          ) : (
            <ul className="area-list">
              {shown.map((a) => (
                <li key={a.id}>
                  <strong>{a.postalCode}</strong>
                  <span>{a.name}<small>{a.city}, {a.state}</small></span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="add-area-title">
          <div className="panel-header"><h2 id="add-area-title"><Plus size={19} /> Add a PIN code</h2></div>
          {error && <div className="form-error" role="alert">{error}</div>}
          {success && <div className="form-success" role="status">{success}</div>}
          <form onSubmit={submit} noValidate>
            <label className="input-label" htmlFor="a-pin">PIN code</label>
            <div className="input-wrap"><input id="a-pin" inputMode="numeric" autoComplete="off" value={form.postalCode} onChange={set("postalCode")} placeholder="110016" /></div>
            <label className="input-label" htmlFor="a-name">Area name</label>
            <div className="input-wrap"><input id="a-name" value={form.name} onChange={set("name")} placeholder="Hauz Khas" /></div>
            <div className="form-pair">
              <div>
                <label className="input-label" htmlFor="a-city">City</label>
                <div className="input-wrap"><input id="a-city" value={form.city} onChange={set("city")} /></div>
              </div>
              <div>
                <label className="input-label" htmlFor="a-state">State</label>
                <div className="input-wrap"><input id="a-state" value={form.state} onChange={set("state")} /></div>
              </div>
            </div>
            <button type="submit" className="primary-button form-submit" disabled={busy}>{busy ? "Adding…" : "Add PIN code"}</button>
          </form>
        </section>
      </div>
    </AgencyShell>
  );
}
