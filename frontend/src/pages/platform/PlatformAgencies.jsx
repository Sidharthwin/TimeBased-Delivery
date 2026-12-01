import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Building2, Plus, RefreshCw, Search } from "lucide-react";
import PlatformShell from "./PlatformShell";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";

const STATUSES = [
  { id: "", label: "All" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
];

// Every courier agency registered on OnTime. Nothing is hard-coded: agencies
// exist only because a platform admin added them.
export default function PlatformAgencies() {
  const [params, update] = useUrlFilters();
  const location = useLocation();
  const [flash] = useState(location.state?.flash || "");
  const status = STATUSES.some((s) => s.id === params.get("status")) ? params.get("status") : "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
  const { data, loading, error, reload } = useApiData(() => adminApi.listAgencies({ q: q || undefined, status: status || undefined }), { key: `${q}|${status}`, initial: [] });

  return (
    <PlatformShell
      title="Courier agencies"
      subtitle="Register courier companies, switch them on or off, and see how they're doing."
      actions={<Link to="/admin/agencies/new" className="primary-button compact"><Plus size={17} /> Add agency</Link>}
    >
      {flash && <div className="form-success" role="status">{flash}</div>}
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Agency status">
          {STATUSES.map((s) => (
            <button key={s.label} type="button" aria-pressed={status === s.id} className={`filter-chip${status === s.id ? " active" : ""}`} onClick={() => update({ status: s.id })}>{s.label}</button>
          ))}
        </div>
        <div className="input-wrap search-box">
          <Search size={18} />
          <label className="visually-hidden" htmlFor="agency-search">Search agencies</label>
          <input id="agency-search" value={search} placeholder="Name, slug or PIN code" onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load agencies. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : loading ? (
        <p className="muted">Loading agencies…</p>
      ) : data.length === 0 ? (
        <div className="panel empty-state">
          <Building2 size={34} />
          <h3>{q || status ? "No agencies match" : "No courier agencies yet"}</h3>
          <p>{q || status ? "Try another search or filter." : "Add the first courier company so customers can book with it."}</p>
          {!q && !status && <Link to="/admin/agencies/new" className="primary-button compact">Add agency</Link>}
        </div>
      ) : (
        <ul className="agency-cards">
          {data.map((a) => (
            <li key={a.id}>
              <Link to={`/admin/agencies/${a.id}`} className={`agency-card${a.isActive ? "" : " inactive"}`}>
                <div className="agency-card-head">
                  <AgencyLogo agency={a} />
                  <div>
                    <strong>{a.name}</strong>
                    <small>{a.slug}</small>
                  </div>
                  <span className={`status-badge ${a.isActive ? "tone-success" : "tone-muted"}`}>{a.isActive ? "Active" : "Inactive"}</span>
                </div>
                <dl className="agency-card-stats">
                  <div><dt>PIN codes</dt><dd className={a.pinCodes ? "" : "warn"}>{a.pinCodes}</dd></div>
                  <div><dt>Parcels</dt><dd>{a.consignments}</dd></div>
                  <div><dt>In progress</dt><dd>{a.openConsignments}</dd></div>
                </dl>
                <small className="agency-card-admin">
                  Admin: {a.admins.map((x) => x.name || x.email).join(", ") || "none"} · added {formatDateTime(a.createdAt)}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PlatformShell>
  );
}

// Logo when the agency has one, otherwise its initials.
export function AgencyLogo({ agency, size = 44 }) {
  const initials = agency.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return agency.logoUrl ? (
    <img className="agency-logo" src={agency.logoUrl} alt="" width={size} height={size} />
  ) : (
    <span className="agency-logo initials" style={{ width: size, height: size }} aria-hidden="true">{initials}</span>
  );
}
