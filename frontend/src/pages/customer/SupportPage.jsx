import { Link, useLocation } from "react-router-dom";
import { ChevronRight, LifeBuoy, MessageSquarePlus, RefreshCw } from "lucide-react";
import { useState } from "react";
import CustomerShell from "./CustomerShell";
import { TicketBadge } from "../../components/support/TicketThread";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { supportApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";
import { CATEGORY_LABELS, CUSTOMER_STATUS_LABELS } from "../../utils/support";

const FILTERS = [
  { id: "open", label: "Open" },
  { id: "closed", label: "Resolved & closed" },
  { id: "all", label: "All" },
];

// Customer care home: the customer's requests and a way to start a new one.
export default function SupportPage() {
  const location = useLocation();
  const [flash] = useState(location.state?.flash || "");
  const [params, update] = useUrlFilters();
  const status = FILTERS.some((f) => f.id === params.get("show")) ? params.get("show") : "open";
  const { data, loading, error, reload } = useApiData(() => supportApi.listTickets({ status: status === "all" ? undefined : status }), { key: status, initial: [] });

  return (
    <CustomerShell
      title="Help & customer care"
      subtitle="Ask about a parcel or a booking. Requests about a parcel go straight to its courier."
      actions={<Link to="/customer/support/new" className="primary-button compact"><MessageSquarePlus size={17} /> New request</Link>}
    >
      {flash && <div className="form-success" role="status">{flash}</div>}
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Show requests">
          {FILTERS.map((f) => (
            <button key={f.label} type="button" aria-pressed={status === f.id} className={`filter-chip${status === f.id ? " active" : ""}`} onClick={() => update({ show: f.id === "open" ? "" : f.id })}>{f.label}</button>
          ))}
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load your requests. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? (
          <p className="muted">Loading…</p>
        ) : data.length === 0 ? (
          <div className="empty-state">
            <LifeBuoy size={34} />
            <h3>{status === "open" ? "No open requests" : "No requests here"}</h3>
            <p>If something isn't right with a parcel or booking, tell us and the right courier will reply here.</p>
            <Link to="/customer/support/new" className="primary-button compact">Start a request</Link>
          </div>
        ) : (
          <ul className="ticket-list">
            {data.map((t) => (
              <li key={t.id}>
                <Link to={`/customer/support/${t.id}`} className="ticket-row">
                  <div className="ticket-row-main">
                    <span className="ticket-row-top">
                      <TicketBadge status={t.status} labels={CUSTOMER_STATUS_LABELS} />
                      {t.lastFrom && t.lastFrom !== "CUSTOMER" && t.status !== "CLOSED" && <span className="new-reply">New reply</span>}
                    </span>
                    <strong>{t.subject}</strong>
                    <small>
                      {t.number} · {CATEGORY_LABELS[t.category]} · {t.agency?.name || "OnTime support"}
                      {t.consignment && <> · <code>{t.consignment.trackingNumber}</code></>}
                    </small>
                  </div>
                  <span className="ticket-row-when">{formatDateTime(t.lastMessageAt)}<ChevronRight size={18} /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </CustomerShell>
  );
}
