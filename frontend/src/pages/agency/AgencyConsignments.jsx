import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, RefreshCw, Search, UserRound } from "lucide-react";
import AgencyShell from "./AgencyShell";
import StatusBadge from "../../components/StatusBadge";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { formatSlotDate, formatTime } from "../../utils/format";
import { AGENCY_STATUS_LABELS, CONSIGNMENT_STATUS_ORDER } from "./agencyContext";

const PAGE_SIZE = 20;
const QUEUES = [
  { id: "", label: "All parcels" },
  { id: "unassigned", label: "No worker yet", query: { assigned: "no" } },
  { id: "no-slot", label: "Waiting for a slot", query: { slot: "none" } },
];

// Filters live in the URL so a filtered list can be bookmarked or shared.
export default function AgencyConsignments() {
  const [params, setParams] = useSearchParams();
  const status = CONSIGNMENT_STATUS_ORDER.includes(params.get("status")) ? params.get("status") : "";
  const queue = params.get("assigned") === "no" ? "unassigned" : params.get("slot") === "none" ? "no-slot" : "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);

  // Search as you type, a moment after the last keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.trim() !== q) update({ q: search.trim() || null, page: null });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, { replace: true });
  }

  const queueQuery = QUEUES.find((x) => x.id === queue)?.query || {};
  const key = JSON.stringify({ status, q, page, queue });
  const { data, loading, error, reload } = useApiData(
    () => agencyApi.listConsignments({ status: status || undefined, q: q || undefined, page, limit: PAGE_SIZE, ...queueQuery }),
    { key, select: (res) => res, initial: null }
  );
  const items = data?.data || [];
  const pages = data?.pagination?.totalPages || 1;

  return (
    <AgencyShell title="Consignments" subtitle="Every parcel booked with your agency.">
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Work queue">
          {QUEUES.map((x) => (
            <button
              key={x.id}
              type="button"
              aria-pressed={queue === x.id}
              className={`filter-chip${queue === x.id ? " active" : ""}`}
              onClick={() => update({ assigned: x.query?.assigned || null, slot: x.query?.slot || null, page: null })}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div className="toolbar-fields">
          <label className="visually-hidden" htmlFor="status-filter">Status</label>
          <div className="input-wrap select-wrap">
            <select id="status-filter" value={status} onChange={(e) => update({ status: e.target.value || null, page: null })}>
              <option value="">Any status</option>
              {CONSIGNMENT_STATUS_ORDER.map((s) => <option key={s} value={s}>{AGENCY_STATUS_LABELS[s]}</option>)}
            </select>
          </div>
          <div className="input-wrap search-box">
            <Search size={18} />
            <label className="visually-hidden" htmlFor="consignment-search">Search consignments</label>
            <input
              id="consignment-search"
              value={search}
              placeholder="Tracking no., receiver, PIN or customer"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load consignments. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? (
          <p className="muted">Loading consignments…</p>
        ) : items.length === 0 ? (
          <p className="muted">
            {q || status || queue ? "No consignments match these filters." : "No consignments yet. Parcels customers book with your agency will appear here."}
          </p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table consignment-table">
                <thead>
                  <tr>
                    <th scope="col">Parcel</th>
                    <th scope="col">Deliver to</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Delivery slot</th>
                    <th scope="col">Worker</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/agency/consignments/${c.id}`} className="row-link"><code>{c.trackingNumber}</code></Link>
                      </td>
                      <td>{c.receiverName}<small>{c.receiverPostalCode}</small></td>
                      <td>{c.customer?.name || "—"}<small>{c.customer?.email}</small></td>
                      <td>
                        {c.activeBooking ? (
                          <>
                            {formatSlotDate(c.activeBooking.slot.date)}
                            <small>{formatTime(c.activeBooking.slot.startTime)} – {formatTime(c.activeBooking.slot.endTime)}</small>
                          </>
                        ) : (
                          <span className="muted">Not booked</span>
                        )}
                      </td>
                      <td>
                        {c.activeAssignment ? (
                          <span className="worker-chip"><UserRound size={14} /> {c.activeAssignment.employee.name}</span>
                        ) : (
                          <span className="muted">Unassigned</span>
                        )}
                      </td>
                      <td><StatusBadge status={c.status} labels={AGENCY_STATUS_LABELS} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <nav className="pager" aria-label="Pages">
              <span>{data.pagination.total} {data.pagination.total === 1 ? "parcel" : "parcels"} · page {page} of {pages}</span>
              <div>
                <button type="button" className="secondary-button compact" disabled={page <= 1} onClick={() => update({ page: page - 1 > 1 ? String(page - 1) : null })}>
                  <ChevronLeft size={16} /> Previous
                </button>
                <button type="button" className="secondary-button compact" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>
                  Next <ChevronRight size={16} />
                </button>
              </div>
            </nav>
          </>
        )}
      </section>
    </AgencyShell>
  );
}
