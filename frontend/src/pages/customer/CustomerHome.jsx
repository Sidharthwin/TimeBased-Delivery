import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, CheckCircle2, ClipboardList, History, LifeBuoy, Package, PackagePlus, RefreshCw, Truck,
} from "lucide-react";
import CustomerShell from "./CustomerShell";
import ParcelCard from "../../components/ParcelCard";
import ActiveDeliveryCard from "../../components/ActiveDeliveryCard";
import CancelSlotDialog from "../../components/CancelSlotDialog";
import StatTile from "../../components/StatTile";
import BookingHistoryList, { sortBookingsByActivity } from "../../components/BookingHistoryList";
import { useAuth } from "../../auth/useAuth";
import { useApiData } from "../../hooks/useApiData";
import { customerApi } from "../../services/api";
import { greeting } from "../../utils/format";
import { sortActive } from "../../utils/delivery";

const ACTIVE_COUNT = 3;
const RECENT_COUNT = 4;
const HISTORY_COUNT = 5;

// Every figure here is counted from the customer's own records; with no
// records every number is 0.
function summarise(consignments) {
  const count = (...statuses) => consignments.filter((c) => statuses.includes(c.status)).length;
  return {
    total: consignments.length,
    inTransit: count("PICKED_UP", "IN_TRANSIT"),
    outForDelivery: count("OUT_FOR_DELIVERY"),
    delivered: count("DELIVERED"),
  };
}

export default function CustomerHome() {
  const { user } = useAuth();
  const parcels = useApiData(() => customerApi.listConsignments(), { initial: [] });
  const bookings = useApiData(() => customerApi.listBookings(), { initial: [] });

  const consignments = parcels.data;
  const stats = summarise(consignments);
  const active = sortActive(consignments);
  const [cancelBooking, setCancelBooking] = useState(null);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const recent = consignments.slice(0, RECENT_COUNT); // API returns newest first
  const history = sortBookingsByActivity(bookings.data).slice(0, HISTORY_COUNT);
  const firstName = (user?.name || "").trim().split(/\s+/)[0];

  function reloadAll() {
    parcels.reload();
    bookings.reload();
  }

  function slotCancelled() {
    setCancelBooking(null);
    setNotice({ type: "success", text: "Delivery slot cancelled. The parcel is still booked; choose a new slot any time." });
    parcels.reload({ quiet: true });
    bookings.reload({ quiet: true });
  }

  return (
    <CustomerShell>
      <section className="welcome-card">
        <div>
          <h1 className="welcome-kicker">{greeting()}{firstName ? `, ${firstName}` : ""}</h1>
          <p className="welcome-title">Send a parcel at a time that suits you.</p>
          <p className="welcome-sub">Book a parcel, pick a delivery slot and follow it here.</p>
        </div>
        <Link to="/customer/consignments/new" className="primary-button book-cta">
          <PackagePlus size={22} /> Book a parcel
        </Link>
      </section>

      {parcels.error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load your parcels. {parcels.error}</p>
          <button type="button" className="secondary-button compact" onClick={reloadAll}>
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Your parcels at a glance" aria-busy={parcels.loading}>
            <StatTile icon={ClipboardList} label="Total bookings" value={stats.total} loading={parcels.loading} />
            <StatTile icon={Package} label="In transit" hint="Picked up or on the way" value={stats.inTransit} loading={parcels.loading} />
            <StatTile icon={Truck} label="Out for delivery" value={stats.outForDelivery} loading={parcels.loading} tone="amber" />
            <StatTile icon={CheckCircle2} label="Delivered" value={stats.delivered} loading={parcels.loading} tone="green" />
          </section>

          <section className="panel" aria-labelledby="active-title" aria-busy={parcels.loading}>
            <div className="panel-header">
              <h2 id="active-title"><Truck size={19} /> Active deliveries</h2>
              {active.length > ACTIVE_COUNT && (
                <Link to="/customer/parcels?show=active" className="text-link">See all {active.length} <ArrowRight size={15} /></Link>
              )}
            </div>
            {notice.text && (
              <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>
            )}
            {parcels.loading ? (
              <p className="muted">Loading…</p>
            ) : active.length === 0 ? (
              <div className="upcoming-empty">
                <p>{stats.total ? "Nothing on its way right now." : "You have no deliveries yet."}</p>
                <Link to="/customer/consignments/new" className="text-link">Book a parcel <ArrowRight size={15} /></Link>
              </div>
            ) : (
              <div className="delivery-list">
                {active.slice(0, ACTIVE_COUNT).map((c) => (
                  <ActiveDeliveryCard
                    key={c.id}
                    consignment={c}
                    onCancelSlot={(b) => {
                      setNotice({ type: "", text: "" });
                      setCancelBooking(b);
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="panel" aria-labelledby="recent-title">
            <div className="panel-header">
              <h2 id="recent-title"><Package size={19} /> Recent parcels</h2>
              <div className="panel-tools">
                {consignments.length > RECENT_COUNT && (
                  <Link to="/customer/parcels" className="text-link">See all {consignments.length} <ArrowRight size={15} /></Link>
                )}
                <button type="button" className="icon-button" onClick={reloadAll} disabled={parcels.loading} aria-label="Refresh">
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>
            {parcels.loading ? (
              <p className="muted">Loading your parcels…</p>
            ) : recent.length === 0 ? (
              <div className="empty-state">
                <PackagePlus size={34} />
                <h3>No parcels yet</h3>
                <p>Book your first parcel and choose a delivery time when someone will be home.</p>
                <Link to="/customer/consignments/new" className="primary-button compact">Book a parcel</Link>
              </div>
            ) : (
              <div className="parcel-grid">
                {recent.map((c) => <ParcelCard key={c.id} consignment={c} />)}
              </div>
            )}
          </section>
        </>
      )}

      <section className="panel" aria-labelledby="history-title">
        <div className="panel-header">
          <h2 id="history-title"><History size={19} /> Booking history</h2>
          {bookings.data.length > HISTORY_COUNT && (
            <Link to="/customer/bookings" className="text-link">Full history <ArrowRight size={15} /></Link>
          )}
        </div>
        {bookings.loading ? (
          <p className="muted">Loading…</p>
        ) : bookings.error ? (
          <p className="muted">Couldn't load booking history. {bookings.error}</p>
        ) : history.length === 0 ? (
          <p className="muted">No delivery slots booked yet. Slots you book, change or cancel will appear here.</p>
        ) : (
          <BookingHistoryList bookings={history} />
        )}
      </section>
      <section className="panel help-panel" aria-labelledby="help-title">
        <LifeBuoy size={26} aria-hidden="true" />
        <div>
          <h2 id="help-title">Need help with a delivery?</h2>
          <p>Tell us what's wrong. Requests about a parcel go straight to its courier, and replies appear in Help.</p>
        </div>
        <Link to="/customer/support" className="secondary-button compact">Contact customer care</Link>
      </section>

      <CancelSlotDialog
        booking={cancelBooking}
        onCancel={() => setCancelBooking(null)}
        onDone={slotCancelled}
        onError={(text) => {
          setCancelBooking(null);
          setNotice({ type: "error", text });
          parcels.reload({ quiet: true });
        }}
      />
    </CustomerShell>
  );
}
