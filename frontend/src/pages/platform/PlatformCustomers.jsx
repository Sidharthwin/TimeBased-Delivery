import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Search } from "lucide-react";
import PlatformShell from "./PlatformShell";
import Pager from "../../components/Pager";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";

const STATUSES = [
  { id: "", label: "All current" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Deactivated" },
  { id: "deleted", label: "Deleted" },
];

export function CustomerStatus({ c }) {
  if (c.deletedAt) return <span className="status-badge tone-muted">Deleted</span>;
  return <span className={`status-badge ${c.isActive ? "tone-success" : "tone-danger"}`}>{c.isActive ? "Active" : "Deactivated"}</span>;
}

export default function PlatformCustomers() {
  const [params, update] = useUrlFilters();
  const status = STATUSES.some((s) => s.id === params.get("status")) ? params.get("status") : "";
  const q = params.get("q") || "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim(), page: "" }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
  const { data, loading, error, reload } = useApiData(
    () => adminApi.listCustomers({ q: q || undefined, status: status || undefined, page }),
    { key: `${q}|${status}|${page}`, select: (res) => res, initial: null }
  );
  const rows = data?.data || [];

  return (
    <PlatformShell title="Customers" subtitle="People who book parcels on OnTime. Agency staff are managed by their agency.">
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Account status">
          {STATUSES.map((s) => (
            <button key={s.label} type="button" aria-pressed={status === s.id} className={`filter-chip${status === s.id ? " active" : ""}`} onClick={() => update({ status: s.id, page: "" })}>{s.label}</button>
          ))}
        </div>
        <div className="input-wrap search-box">
          <Search size={18} />
          <label className="visually-hidden" htmlFor="customer-search">Search customers</label>
          <input id="customer-search" value={search} placeholder="Name, email or phone" onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load customers. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? (
          <p className="muted">Loading customers…</p>
        ) : rows.length === 0 ? (
          <p className="muted">{q || status ? "No customers match." : "No customers have signed up yet."}</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table customer-table">
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Parcels</th>
                    <th scope="col">Bookings</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/admin/customers/${c.id}`} className="row-link">{c.deletedAt ? "Deleted account" : c.name || "No name"}</Link>
                        <small>{c.deletedAt ? "Personal details removed" : `${c.email} · ${c.signInMethod}`}</small>
                      </td>
                      <td>{c.phone || <span className="muted">—</span>}</td>
                      <td>{c.consignments}</td>
                      <td>{c.bookings}</td>
                      <td>{formatDateTime(c.createdAt)}</td>
                      <td><CustomerStatus c={c} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager pagination={data.pagination} noun="customer" onPage={(p) => update({ page: p > 1 ? String(p) : "" })} />
          </>
        )}
      </section>
    </PlatformShell>
  );
}
