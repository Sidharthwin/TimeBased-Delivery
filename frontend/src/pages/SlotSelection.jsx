import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CheckCircle2 } from "lucide-react";
import CustomerShell from "./customer/CustomerShell";
import SlotCard from "../components/SlotCard";
import { customerApi } from "../services/api";
import { addDays, formatSlot, formatSlotDate, isBookable, toDateInput } from "../utils/format";

const DAYS_SHOWN = 7;

// Hide today's windows that have already ended; the backend only checks the date.
function hasEnded(slot) {
  const now = new Date();
  if (slot.date !== toDateInput(now)) return false;
  const [h, m] = slot.endTime.split(":").map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}

// Pick (or change) the delivery slot for one consignment.
export default function SlotSelection() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const justCreated = location.state?.justCreated;

  const [consignment, setConsignment] = useState(null);
  const [loadError, setLoadError] = useState("");

  const today = useMemo(() => new Date(), []);
  const days = useMemo(() => Array.from({ length: DAYS_SHOWN }, (_, i) => toDateInput(addDays(today, i))), [today]);
  const [date, setDate] = useState(days[0]);

  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [selected, setSelected] = useState(null);

  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    customerApi
      .getConsignment(id)
      .then((res) => !cancelled && setConsignment(res.data))
      .catch((err) => !cancelled && setLoadError(err.message));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const agencyId = consignment?.agencyId;
  const booking = consignment?.activeBooking?.status === "CONFIRMED" ? consignment.activeBooking : null;

  const loadSlots = useCallback(
    (signal) => {
      setSlotsLoading(true);
      setSlotsError("");
      return customerApi
        .availableSlots({ agencyId, date })
        .then((res) => {
          if (signal?.cancelled) return;
          setSlots((res.data || []).filter((slot) => !hasEnded(slot)));
        })
        .catch((err) => !signal?.cancelled && setSlotsError(err.message))
        .finally(() => !signal?.cancelled && setSlotsLoading(false));
    },
    [agencyId, date]
  );

  useEffect(() => {
    if (!agencyId) return undefined;
    const signal = { cancelled: false };
    setSelected(null);
    loadSlots(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [agencyId, loadSlots]);

  async function handleConfirm() {
    if (!selected) return;
    setSubmitError("");
    setSubmitting(true);
    try {
      if (booking) {
        await customerApi.rescheduleBooking(booking.id, selected.id);
      } else {
        await customerApi.createBooking({ consignmentId: id, slotId: selected.id });
      }
      navigate(`/customer/consignments/${id}`, {
        replace: true,
        state: { notice: booking ? "Delivery slot changed." : "Delivery slot booked." },
      });
    } catch (err) {
      setSubmitError(err.message);
      setSubmitting(false);
      // 409 = the slot filled up (or the booking changed) meanwhile: show fresh availability.
      if (err.status === 409) {
        setSelected(null);
        loadSlots();
      }
    }
  }

  if (loadError) {
    return (
      <CustomerShell title="Choose a delivery slot">
        <div className="form-error" role="alert">{loadError}</div>
        <Link to="/customer/parcels" className="back-link"><ArrowLeft size={16} /> Back to my parcels</Link>
      </CustomerShell>
    );
  }

  if (!consignment) {
    return <CustomerShell title="Choose a delivery slot"><p className="muted">Loading…</p></CustomerShell>;
  }

  const bookable = isBookable(consignment.status);

  return (
    <CustomerShell
      title={booking ? "Change delivery slot" : "Choose a delivery slot"}
      subtitle={`${consignment.agency?.name} delivers to ${consignment.receiverName}, ${consignment.receiverPostalCode}.`}
    >
      <Link to={`/customer/consignments/${id}`} className="back-link"><ArrowLeft size={16} /> Parcel details</Link>

      {justCreated && (
        <div className="form-success" role="status">
          Parcel created. Tracking number <code>{consignment.trackingNumber}</code>. Now pick when it should be delivered.
        </div>
      )}

      {!bookable ? (
        <div className="form-error" role="alert">This parcel is {consignment.status.toLowerCase()} and can no longer be scheduled.</div>
      ) : consignment.status === "OUT_FOR_DELIVERY" ? (
        <div className="form-error" role="alert">This parcel is already out for delivery, so its slot can't be changed now. Contact customer care if you need help.</div>
      ) : consignment.activeBooking?.status === "COMPLETED" ? (
        <div className="form-error" role="alert">This parcel's delivery booking is already completed.</div>
      ) : (
        <div className="slot-layout">
          <section className="panel">
            <div className="panel-header">
              <h2><CalendarDays size={18} /> Pick a day</h2>
            </div>
            <div className="date-strip" role="tablist" aria-label="Delivery day">
              {days.map((day, i) => (
                <button
                  key={day}
                  type="button"
                  role="tab"
                  aria-selected={day === date}
                  className={`date-chip${day === date ? " active" : ""}`}
                  onClick={() => setDate(day)}
                >
                  <small>{i === 0 ? "Today" : i === 1 ? "Tomorrow" : formatSlotDate(day, { weekday: "short" })}</small>
                  <strong>{formatSlotDate(day, { day: "numeric" })}</strong>
                  <small>{formatSlotDate(day, { month: "short" })}</small>
                </button>
              ))}
            </div>

            <h3 className="slot-heading">{formatSlotDate(date, { weekday: "long", day: "numeric", month: "long" })}</h3>
            {slotsError && <div className="form-error" role="alert">{slotsError}</div>}
            {slotsLoading ? (
              <p className="muted">Checking availability…</p>
            ) : slots.length === 0 ? (
              <div className="empty-state small">
                <p>No delivery windows left on this day. Try another day.</p>
              </div>
            ) : (
              <div className="slot-grid">
                {slots.map((slot) => (
                  <SlotCard
                    key={slot.id}
                    slot={slot}
                    selected={selected?.id === slot.id}
                    current={booking?.slotId === slot.id}
                    disabled={booking?.slotId === slot.id || submitting}
                    onSelect={setSelected}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="panel summary-panel">
            <h2>Summary</h2>
            <dl className="summary-list">
              <div><dt>Parcel</dt><dd><code>{consignment.trackingNumber}</code></dd></div>
              <div><dt>Courier</dt><dd>{consignment.agency?.name}</dd></div>
              {booking && <div><dt>Current slot</dt><dd>{formatSlot(booking.slot)}</dd></div>}
              <div>
                <dt>{booking ? "New slot" : "Delivery slot"}</dt>
                <dd>{selected ? formatSlot(selected) : <span className="muted">Not selected</span>}</dd>
              </div>
            </dl>

            {submitError && <div className="form-error" role="alert">{submitError}</div>}

            <button type="button" className="primary-button" disabled={!selected || submitting} onClick={handleConfirm}>
              <CheckCircle2 size={17} />
              {submitting ? "Saving…" : booking ? "Confirm new slot" : "Confirm slot"}
            </button>
            <p className="input-hint">Slots aren't held until you confirm. If one fills up first, we'll show what's left.</p>
          </aside>
        </div>
      )}
    </CustomerShell>
  );
}
