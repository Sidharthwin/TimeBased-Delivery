import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Search, UserRound } from "lucide-react";
import PlatformShell from "./PlatformShell";
import Pager from "../../components/Pager";
import StatusBadge from "../../components/StatusBadge";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/api";
import { STAFF_STATUS_LABELS, formatSlotDate, formatTime } from "../../utils/format";

const FLAGS = [
  { id: "", label: "All parcels" },
  { id: "overdue", label: "Overdue" },
  { id: "failed", label: "Failed delivery" },
  { id: "unassigned", label: "No worker" },
];

// Every parcel on the platform, across agencies.
export default function PlatformConsignments() {
  const [params, update] = useUrlFilters();
  const flag = FLAGS.some((f) => f.id === params.get("flag")) ? params.get("flag") : "";
  const status = STAFF_STATUS_LABELS[params.get("status")] ? params.get("status") : "";
  const agencyId = params.get("agencyId") || "";
  const q = params.get("q") || "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim(), page: "" }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
  const agencies = useApiData(() => adminApi.listAgencies(), { initial: [] });
  const { data, loading, error, reload } = useApiData(
    () => adminApi.listConsignments({ agencyId: agencyId || undefined, status: status || undefined, flag: flag || undefined, q: q || undefined, page }),
    { key: JSON.stringify({ agencyId, status, flag, q, page }), select: (res) => res, initial: null }
  );
  const rows = data?.data || [];

  return (
    <PlatformShell title="All consignments" subtitle="Parcels across every agency. Use the filters to find delayed or failed deliveries.">
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Show">
          {FLAGS.map((f) => (
            <button key={f.label} type="button" aria-pressed={flag === f.id} className={`filter-chip${flag === f.id ? " active" : ""}`} onClick={() => update({ flag: f.id, status: "", page: "" })}>{f.label}</button>
          ))}
        </div>
      </div>
      <div className="list-toolbar">
        <div className="toolbar-fields">
          <label className="visually-hidden" htmlFor="f-agency">Agency</label>
          <div className="input-wrap select-wrap">
            <select id="f-agency" value={agencyId} onChange={(e) => update({ agencyId: e.target.value, page: "" })}>
              <option value="">All agencies</option>
              {agencies.data.map((a) => <option key={a.id} value={a.id}>{a.name}{a.isActive ? "" : " (inactive)"}</option>)}
            </select>
          </div>
          <label className="visually-hidden" htmlFor="f-status">Status</label>
          <div className="input-wrap select-wrap">
            <select id="f-status" value={status} disabled={!!flag} onChange={(e) => update({ status: e.target.value, page: "" })}>
              <option value="">Any status</option>
              {Object.entries(STAFF_STATUS_LABELS).map(([s, label]) => <option key={s} value={s}>{label}</option>)}
            </select>
          </div>
        </div>
        <div className="input-wrap search-box">
          <Search size={18} />
          <label className="visually-hidden" htmlFor="all-search">Search parcels</label>
          <input id="all-search" value={search} placeholder="Tracking no., receiver or customer" onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load consignments. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? <p className="muted">Loading…</p> : rows.length === 0 ? (
          <p className="muted">No consignments match these filters.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th scope="col">Parcel</th><th scope="col">Agency</th><th scope="col">Customer</th><th scope="col">Route</th><th scope="col">Slot</th><th scope="col">Worker</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <td><code>{c.trackingNumber}</code><small>{c.receiverName}</small></td>
                      <td><Link to={`/admin/agencies/${c.agency.id}`} className="row-link">{c.agency.name}</Link>{!c.agency.isActive && <small>Inactive agency</small>}</td>
                      <td>{c.customer ? <Link to={`/admin/customers/${c.customer.id}`} className="row-link">{c.customer.name || "Customer"}</Link> : "—"}<small>{c.customer?.email}</small></td>
                      <td>{c.senderPostalCode} → {c.receiverPostalCode}</td>
                      <td>{c.activeBooking ? <>{formatSlotDate(c.activeBooking.slot.date)}<small>{formatTime(c.activeBooking.slot.startTime)} – {formatTime(c.activeBooking.slot.endTime)}</small></> : <span className="muted">Not booked</span>}</td>
                      <td>{c.worker ? <span className="worker-chip"><UserRound size={14} /> {c.worker.name}</span> : <span className="muted">—</span>}</td>
                      <td><StatusBadge status={c.status} labels={STAFF_STATUS_LABELS} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager pagination={data.pagination} noun="parcel" onPage={(p) => update({ page: p > 1 ? String(p) : "" })} />
          </>
        )}
      </section>
    </PlatformShell>
  );
}
