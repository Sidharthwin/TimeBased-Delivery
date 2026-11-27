import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, CalendarPlus, MapPin, Package, Search, XCircle } from "lucide-react";
import CustomerShell from "./CustomerShell";
import StatusBadge from "../../components/StatusBadge";
import StatusTimeline from "../../components/StatusTimeline";
import { customerApi } from "../../services/api";
import { formatSlot, isBookable } from "../../utils/format";

// One consignment: addresses, delivery slot (book / change / cancel) and status timeline.
export default function ConsignmentDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [consignment, setConsignment] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [actionError, setActionError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Clear the one-time notice from history so a refresh doesn't show it again.
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    let cancelled = false;
    customerApi
      .getConsignment(id)
      .then((res) => {
        if (cancelled) return;
        setConsignment(res.data);
        setError("");
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  async function handleCancelBooking() {
    const booking = consignment.activeBooking;
    if (!window.confirm(`Cancel the delivery slot ${formatSlot(booking.slot)}?`)) return;
    setActionError("");
    setNotice("");
    setCancelling(true);
    try {
      await customerApi.cancelBooking(booking.id);
      setNotice("Delivery slot cancelled. You can choose a new one any time.");
      setReloadKey((k) => k + 1);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setCancelling(false);
    }
  }

  if (error) {
    return (
      <CustomerShell title="Parcel">
        <div className="form-error" role="alert">{error}</div>
        <Link to="/customer" className="back-link"><ArrowLeft size={16} /> Back to my deliveries</Link>
      </CustomerShell>
    );
  }

  if (!consignment) {
    return <CustomerShell title="Parcel"><p className="muted">Loading parcel…</p></CustomerShell>;
  }

  const c = consignment;
  const booking = c.activeBooking;
  const bookable = isBookable(c.status);
  const canChange = bookable && booking?.status === "CONFIRMED";

  return (
    <CustomerShell
      title={`Parcel to ${c.receiverName}`}
      subtitle={<><code>{c.trackingNumber}</code> · {c.agency?.name}</>}
      actions={<StatusBadge status={c.status} />}
    >
      <Link to="/customer" className="back-link"><ArrowLeft size={16} /> My deliveries</Link>

      {notice && <div className="form-success" role="status">{notice}</div>}
      {actionError && <div className="form-error" role="alert">{actionError}</div>}

      <div className="detail-grid">
        <section className="panel">
          <div className="panel-header">
            <h2><CalendarClock size={18} /> Delivery slot</h2>
          </div>

          {booking ? (
            <div className="booked-slot">
              <strong>{formatSlot(booking.slot)}</strong>
              <span className="muted">
                {booking.status === "COMPLETED" ? "Delivery completed" : "Confirmed"}
              </span>
            </div>
          ) : bookable ? (
            <p className="muted">No delivery slot booked yet.</p>
          ) : (
            <p className="muted">This parcel can no longer be scheduled.</p>
          )}

          {bookable && !booking && (
            <Link to={`/customer/consignments/${c.id}/slots`} className="primary-button">
              <CalendarPlus size={17} /> Choose a delivery slot
            </Link>
          )}

          {canChange && (
            <div className="button-row">
              <Link to={`/customer/consignments/${c.id}/slots`} className="secondary-button">
                Change slot
              </Link>
              <button type="button" className="danger-button" onClick={handleCancelBooking} disabled={cancelling}>
                <XCircle size={16} /> {cancelling ? "Cancelling…" : "Cancel slot"}
              </button>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Status</h2>
            <Link to={`/customer/track?number=${encodeURIComponent(c.trackingNumber)}`} className="text-link">
              <Search size={14} /> Public tracking
            </Link>
          </div>
          <StatusTimeline status={c.status} history={c.statusHistory} />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2><MapPin size={18} /> Route</h2>
          </div>
          <div className="address-pair">
            <div>
              <h4>From</h4>
              <p><strong>{c.senderName}</strong></p>
              <p>{c.senderAddress}</p>
              <p>{c.senderPostalCode} · {c.senderPhone}</p>
            </div>
            <div>
              <h4>To</h4>
              <p><strong>{c.receiverName}</strong></p>
              <p>{c.receiverAddress}</p>
              <p>{c.receiverPostalCode} · {c.receiverPhone}</p>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2><Package size={18} /> Package</h2>
          </div>
          <dl className="summary-list">
            <div><dt>Contents</dt><dd>{c.packageDescription}</dd></div>
            <div><dt>Weight</dt><dd>{Number(c.packageWeight)} kg</dd></div>
          </dl>
        </section>
      </div>
    </CustomerShell>
  );
}
