import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Search } from "lucide-react";
import Pager from "../Pager";
import { TicketBadge } from "./TicketThread";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { formatDateTime } from "../../utils/format";
import { CATEGORY_LABELS, PRIORITY_LABELS, TICKET_STATUS_LABELS } from "../../utils/support";

const STATUS_FILTERS = [
  { id: "open", label: "Open" },
  ...["OPEN", "IN_PROGRESS", "AWAITING_CUSTOMER", "RESOLVED", "CLOSED"].map((s) => ({ id: s, label: TICKET_STATUS_LABELS[s] })),
  { id: "all", label: "All" },
];

// Ticket queue for agency customer care and OnTime platform support.
// mode: "agency" (assignment filters) | "platform" (scope / agency filters).
export default function StaffTicketList({ api, basePath, mode, agencies = [] }) {
  const [params, update] = useUrlFilters();
  const status = STATUS_FILTERS.some((f) => f.id === params.get("status")) ? params.get("status") : "open";
  const assigned = ["me", "none"].includes(params.get("assigned")) ? params.get("assigned") : "";
  const scope = params.get("scope") === "platform" ? "platform" : "";
  const agencyId = params.get("agencyId") || "";
  const q = params.get("q") || "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const [search, setSearch] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => search.trim() !== q && update({ q: search.trim(), page: "" }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = {
    status: status === "all" ? undefined : status,
    q: q || undefined,
    page,
    ...(mode === "agency" && assigned ? { assigned } : {}),
    ...(mode === "platform" && scope ? { scope } : {}),
    ...(mode === "platform" && !scope && agencyId ? { agencyId } : {}),
  };
  const { data, loading, error, reload } = useApiData(() => api.listTickets(query), { key: JSON.stringify(query), select: (res) => res, initial: null });
  const rows = data?.data || [];

  return (
    <>
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Status">
          {STATUS_FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={status === f.id} className={`filter-chip${status === f.id ? " active" : ""}`} onClick={() => update({ status: f.id === "open" ? "" : f.id, page: "" })}>
              {f.label}{f.id === "open" && data ? <span>{data.openCount}</span> : null}
            </button>
          ))}
        </div>
      </div>
      <div className="list-toolbar">
        <div className="toolbar-fields">
          {mode === "agency" && (
            <>
              <label className="visually-hidden" htmlFor="t-assigned">Assigned</label>
              <div className="input-wrap select-wrap">
                <select id="t-assigned" value={assigned} onChange={(e) => update({ assigned: e.target.value, page: "" })}>
                  <option value="">Anyone</option>
                  <option value="me">Assigned to me</option>
                  <option value="none">Not assigned</option>
                </select>
              </div>
            </>
          )}
          {mode === "platform" && (
            <>
              <label className="visually-hidden" htmlFor="t-scope">Queue</label>
              <div className="input-wrap select-wrap">
                <select id="t-scope" value={scope ? "platform" : agencyId} onChange={(e) => update(e.target.value === "platform" ? { scope: "platform", agencyId: "", page: "" } : { scope: "", agencyId: e.target.value, page: "" })}>
                  <option value="">All requests</option>
                  <option value="platform">OnTime support only</option>
                  {agencies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            </>
          )}
        </div>
        <div className="input-wrap search-box">
          <Search size={18} />
          <label className="visually-hidden" htmlFor="t-search">Search requests</label>
          <input id="t-search" value={search} placeholder="Ticket, tracking no., subject or customer" onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load requests. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? <p className="muted">Loading…</p> : rows.length === 0 ? (
          <p className="muted">{status === "open" && !q ? "No open requests. Nice work." : "No requests match these filters."}</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table ticket-table">
                <thead>
                  <tr>
                    <th scope="col">Request</th>
                    <th scope="col">Customer</th>
                    {mode === "platform" && <th scope="col">Handled by</th>}
                    <th scope="col">Parcel</th>
                    {mode === "agency" && <th scope="col">Assigned</th>}
                    <th scope="col">Last activity</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id} className={t.lastFrom === "CUSTOMER" && t.status !== "CLOSED" && t.status !== "RESOLVED" ? "needs-reply" : ""}>
                      <td className="wrap-cell">
                        <Link to={`${basePath}/${t.id}`} className="row-link">{t.subject}</Link>
                        <small>{t.number} · {CATEGORY_LABELS[t.category]}{t.priority !== "NORMAL" ? ` · ${PRIORITY_LABELS[t.priority]} priority` : ""}</small>
                      </td>
                      <td>{t.customer?.name || "—"}<small>{t.customer?.email}</small></td>
                      {mode === "platform" && <td>{t.agency?.name || <strong>OnTime support</strong>}</td>}
                      <td>{t.consignment ? <code>{t.consignment.trackingNumber}</code> : <span className="muted">—</span>}</td>
                      {mode === "agency" && <td>{t.assignedTo?.name || <span className="muted">Not assigned</span>}</td>}
                      <td>{formatDateTime(t.lastMessageAt)}<small>{t.lastFrom === "CUSTOMER" ? "Customer wrote last" : "Support replied last"}</small></td>
                      <td><TicketBadge status={t.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager pagination={data.pagination} noun="request" onPage={(p) => update({ page: p > 1 ? String(p) : "" })} />
          </>
        )}
      </section>
    </>
  );
}
