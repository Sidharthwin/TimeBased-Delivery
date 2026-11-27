import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ChevronRight, PackagePlus, RefreshCw } from "lucide-react";
import CustomerShell from "./CustomerShell";
import StatusBadge from "../../components/StatusBadge";
import { customerApi } from "../../services/api";
import { formatSlot, isBookable } from "../../utils/format";

// Lists the customer's consignments with their booked delivery slot.
export default function CustomerHome() {
  const [consignments, setConsignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    customerApi
      .listConsignments()
      .then((res) => {
        if (cancelled) return;
        setConsignments(res.data || []);
        setError("");
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  const active = consignments.filter((c) => isBookable(c.status));
  const needsSlot = active.filter((c) => !c.activeBooking).length;

  return (
    <CustomerShell
      title="My deliveries"
      subtitle="Your parcels, their delivery slots and current status."
      actions={
        <Link to="/customer/consignments/new" className="primary-button compact">
          <PackagePlus size={16} /> Book a delivery
        </Link>
      }
    >
      {error && <div className="form-error" role="alert">{error}</div>}

      {!loading && !error && consignments.length > 0 && (
        <div className="stat-row">
          <div className="stat-tile"><strong>{consignments.length}</strong><span>Total parcels</span></div>
          <div className="stat-tile"><strong>{active.length}</strong><span>In progress</span></div>
          <div className={`stat-tile${needsSlot ? " attention" : ""}`}>
            <strong>{needsSlot}</strong><span>Need a delivery slot</span>
          </div>
        </div>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2>Parcels</h2>
          <button type="button" className="icon-button" onClick={reload} disabled={loading} aria-label="Refresh">
            <RefreshCw size={16} />
          </button>
        </div>

        {loading ? (
          <p className="muted">Loading your parcels…</p>
        ) : error ? (
          <div className="empty-state small">
            <p>We couldn't load your parcels. Please try again.</p>
            <button type="button" className="secondary-button compact" onClick={reload}>Try again</button>
          </div>
        ) : consignments.length === 0 ? (
          <div className="empty-state">
            <PackagePlus size={30} />
            <h3>No parcels yet</h3>
            <p>Book your first delivery and choose a time slot that suits the receiver.</p>
            <Link to="/customer/consignments/new" className="primary-button compact">Book a delivery</Link>
          </div>
        ) : (
          <ul className="consignment-list">
            {consignments.map((c) => (
              <li key={c.id}>
                <Link to={`/customer/consignments/${c.id}`} className="consignment-row">
                  <div className="consignment-main">
                    <div className="consignment-title">
                      <strong>{c.receiverName}</strong>
                      <StatusBadge status={c.status} />
                    </div>
                    <small>
                      <code>{c.trackingNumber}</code> · {c.agency?.name} · to {c.receiverPostalCode}
                    </small>
                  </div>
                  <div className="consignment-slot">
                    {c.activeBooking ? (
                      <span><CalendarClock size={15} /> {formatSlot(c.activeBooking.slot)}</span>
                    ) : isBookable(c.status) ? (
                      <span className="needs-slot">Choose a delivery slot</span>
                    ) : (
                      <span className="muted">No slot</span>
                    )}
                  </div>
                  <ChevronRight size={18} className="row-chevron" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </CustomerShell>
  );
}
