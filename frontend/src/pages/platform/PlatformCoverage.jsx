import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Search } from "lucide-react";
import PlatformShell from "./PlatformShell";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/api";

// Which PIN codes OnTime can serve, and through which agencies.
export default function PlatformCoverage() {
  const [params, update] = useUrlFilters();
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
  const { data, loading, error, reload } = useApiData(() => adminApi.coverage({ q: q || undefined }), { key: q, select: (res) => res, initial: null });
  const rows = data?.data || [];

  return (
    <PlatformShell
      title="PIN code coverage"
      subtitle={data ? `${data.summary.pinCodes} PIN codes listed · ${data.summary.servedByActive} served by at least one active agency` : "Where customers can send parcels."}
    >
      <div className="list-toolbar">
        <p className="muted">A customer can book only when both PIN codes are served by the same active agency.</p>
        <div className="input-wrap search-box">
          <Search size={18} />
          <label className="visually-hidden" htmlFor="cov-search">Search PIN codes</label>
          <input id="cov-search" value={search} placeholder="PIN code, area or city" onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load coverage. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? <p className="muted">Loading…</p> : rows.length === 0 ? (
          <p className="muted">{q ? "No PIN codes match." : "No agency has added PIN codes yet."}</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">PIN code</th><th scope="col">Area</th><th scope="col">Agencies</th></tr></thead>
              <tbody>
                {rows.map((pin) => (
                  <tr key={pin.postalCode}>
                    <td><strong>{pin.postalCode}</strong></td>
                    <td>{pin.name}<small>{pin.city}, {pin.state}</small></td>
                    <td className="wrap-cell">
                      {pin.activeAgencies === 0 && <span className="status-badge tone-danger">No active agency</span>}{" "}
                      {pin.agencies.map((a, i) => (
                        <span key={a.id}>
                          {i > 0 && ", "}
                          <Link to={`/admin/agencies/${a.id}`} className={`row-link${a.isActive ? "" : " muted-link"}`}>{a.name}</Link>{!a.isActive && " (inactive)"}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PlatformShell>
  );
}
