import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PackagePlus, RefreshCw, Search } from "lucide-react";
import CustomerShell from "./CustomerShell";
import ParcelCard from "../../components/ParcelCard";
import { useApiData } from "../../hooks/useApiData";
import { customerApi } from "../../services/api";
import { isBookable } from "../../utils/format";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "active", label: "In progress", test: (c) => isBookable(c.status) },
  { id: "needs-slot", label: "Need a slot", test: (c) => isBookable(c.status) && !c.activeBooking },
  { id: "delivered", label: "Delivered", test: (c) => c.status === "DELIVERED" },
  { id: "cancelled", label: "Cancelled", test: (c) => c.status === "CANCELLED" },
];

// All of the customer's parcels, filterable by status and tracking number.
export default function ParcelsPage() {
  const [params, setParams] = useSearchParams();
  const filterId = FILTERS.some((f) => f.id === params.get("show")) ? params.get("show") : "all";
  const [query, setQuery] = useState("");
  const { data: consignments, loading, error, reload } = useApiData(() => customerApi.listConsignments(), { initial: [] });

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, consignments.filter(f.test).length])),
    [consignments]
  );

  const q = query.trim().toUpperCase();
  const filter = FILTERS.find((f) => f.id === filterId);
  const shown = consignments.filter(
    (c) => filter.test(c) && (!q || c.trackingNumber.includes(q) || c.receiverName.toUpperCase().includes(q))
  );

  return (
    <CustomerShell
      title="My parcels"
      subtitle="Every parcel you've booked, newest first."
      actions={
        <Link to="/customer/consignments/new" className="primary-button compact">
          <PackagePlus size={17} /> Book a parcel
        </Link>
      }
    >
      <div className="list-toolbar">
        <div className="filter-chips" role="tablist" aria-label="Show parcels">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={f.id === filterId}
              className={`filter-chip${f.id === filterId ? " active" : ""}`}
              onClick={() => setParams(f.id === "all" ? {} : { show: f.id }, { replace: true })}
            >
              {f.label} <span>{loading ? "–" : counts[f.id]}</span>
            </button>
          ))}
        </div>
        <div className="input-wrap search-box">
          <Search size={18} />
          <label className="visually-hidden" htmlFor="parcel-search">Search parcels</label>
          <input
            id="parcel-search"
            value={query}
            placeholder="Tracking number or receiver"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load your parcels. {error}</p>
          <button type="button" className="secondary-button compact" onClick={reload}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : loading ? (
        <p className="muted">Loading your parcels…</p>
      ) : consignments.length === 0 ? (
        <div className="panel empty-state">
          <PackagePlus size={34} />
          <h3>No parcels yet</h3>
          <p>When you book a parcel it will appear here.</p>
          <Link to="/customer/consignments/new" className="primary-button compact">Book a parcel</Link>
        </div>
      ) : shown.length === 0 ? (
        <div className="panel empty-state small">
          <p>No parcels match{q ? ` "${query.trim()}"` : ""} in “{filter.label}”.</p>
        </div>
      ) : (
        <div className="parcel-grid">
          {shown.map((c) => <ParcelCard key={c.id} consignment={c} />)}
        </div>
      )}
    </CustomerShell>
  );
}
