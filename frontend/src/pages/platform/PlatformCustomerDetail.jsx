import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarCheck, Headset, Package, Power, RefreshCw, ScrollText, Trash2 } from "lucide-react";
import PlatformShell from "./PlatformShell";
import { CustomerStatus } from "./PlatformCustomers";
import { AuditList } from "./PlatformOverview";
import StatusBadge from "../../components/StatusBadge";
import ConfirmDialog from "../../components/ConfirmDialog";
import { TicketBadge } from "../../components/support/TicketThread";
import { useApiData } from "../../hooks/useApiData";
import { adminApi } from "../../services/api";
import { STAFF_STATUS_LABELS, bookingStatusLabel, formatDateTime, formatSlotDate, formatTime } from "../../utils/format";

const BOOKING_TONES = { CONFIRMED: "tone-info", COMPLETED: "tone-success", CANCELLED: "tone-muted" };

export default function PlatformCustomerDetail() {
  const { id } = useParams();
  const { data: c, loading, error, reload } = useApiData(() => adminApi.getCustomer(id), { key: id });
  const [dialog, setDialog] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  async function act(action, success) {
    setBusy(true);
    setNotice({ type: "", text: "" });
    try {
      const res = await action();
      setNotice({ type: "success", text: typeof success === "function" ? success(res) : success });
      reload({ quiet: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
      setDialog("");
    }
  }

  const back = <Link to="/admin/customers" className="back-link"><ArrowLeft size={16} /> All customers</Link>;
  if (loading) return <PlatformShell>{back}<p className="muted">Loading customer…</p></PlatformShell>;
  if (error || !c) {
    return (
      <PlatformShell>
        {back}
        <div className="panel load-error" role="alert">
          <p>We couldn't load this customer. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      </PlatformShell>
    );
  }

  const deleted = !!c.deletedAt;
  return (
    <PlatformShell>
      {back}
      <header className="dashboard-header">
        <div>
          <h1>{deleted ? "Deleted account" : c.name || "No name"} <CustomerStatus c={c} /></h1>
          <p>{deleted ? `Deleted ${formatDateTime(c.deletedAt)} · personal details removed` : `${c.email}${c.phone ? ` · ${c.phone}` : ""} · signs in with ${c.signInMethod} · joined ${formatDateTime(c.createdAt)}`}</p>
        </div>
        {!deleted && (
          <div className="dashboard-actions action-row">
            {c.isActive ? (
              <button type="button" className="danger-button compact" onClick={() => setDialog("deactivate")}><Power size={16} /> Deactivate</button>
            ) : (
              <button type="button" className="primary-button compact" disabled={busy} onClick={() => act(() => adminApi.setCustomerActive(c.id, true), "Account reactivated. They can sign in again.")}><Power size={16} /> Reactivate</button>
            )}
            <button type="button" className="danger-button compact" onClick={() => setDialog("delete")}><Trash2 size={16} /> Delete account</button>
          </div>
        )}
      </header>

      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}

      <section className="panel" aria-labelledby="c-parcels">
        <div className="panel-header"><h2 id="c-parcels"><Package size={19} /> Parcels ({c.consignments})</h2>{c.openConsignments > 0 && <span className="muted">{c.openConsignments} in progress</span>}</div>
        {c.consignmentList.length === 0 ? <p className="muted">No parcels booked.</p> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Parcel</th><th scope="col">Agency</th><th scope="col">Deliver to</th><th scope="col">Slot</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {c.consignmentList.map((p) => (
                  <tr key={p.id}>
                    <td><code>{p.trackingNumber}</code><small>{formatDateTime(p.createdAt)}</small></td>
                    <td><Link to={`/admin/agencies/${p.agency.id}`} className="row-link">{p.agency.name}</Link></td>
                    <td>{p.receiverName}<small>{p.receiverPostalCode}</small></td>
                    <td>{p.activeBooking ? <>{formatSlotDate(p.activeBooking.slot.date)}<small>{formatTime(p.activeBooking.slot.startTime)} – {formatTime(p.activeBooking.slot.endTime)}</small></> : <span className="muted">Not booked</span>}</td>
                    <td><StatusBadge status={p.status} labels={STAFF_STATUS_LABELS} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="c-bookings">
        <div className="panel-header"><h2 id="c-bookings"><CalendarCheck size={19} /> Booking history ({c.bookings})</h2></div>
        {c.bookingList.length === 0 ? <p className="muted">No delivery slots booked.</p> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Slot</th><th scope="col">Parcel</th><th scope="col">Agency</th><th scope="col">Booking</th><th scope="col">Booked / cancelled</th></tr></thead>
              <tbody>
                {c.bookingList.map((b) => (
                  <tr key={b.id}>
                    <td>{formatSlotDate(b.slot.date)}<small>{formatTime(b.slot.startTime)} – {formatTime(b.slot.endTime)}</small></td>
                    <td><code>{b.consignment?.trackingNumber}</code></td>
                    <td>{b.agency?.name}</td>
                    <td><span className={`status-badge ${BOOKING_TONES[b.status]}`}>{bookingStatusLabel(b.status)}</span></td>
                    <td>{formatDateTime(b.cancelledAt || b.bookedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="c-tickets">
        <div className="panel-header"><h2 id="c-tickets"><Headset size={19} /> Support requests ({c.tickets.length})</h2></div>
        {c.tickets.length === 0 ? <p className="muted">No support requests.</p> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th scope="col">Request</th><th scope="col">Handled by</th><th scope="col">Parcel</th><th scope="col">Last activity</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {c.tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="wrap-cell"><Link to={`/admin/support/${t.id}`} className="row-link">{t.subject}</Link><small>{t.number}</small></td>
                    <td>{t.agency?.name || "OnTime support"}</td>
                    <td>{t.consignment ? <code>{t.consignment.trackingNumber}</code> : "—"}</td>
                    <td>{formatDateTime(t.lastMessageAt)}</td>
                    <td><TicketBadge status={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="c-history">
        <div className="panel-header"><h2 id="c-history"><ScrollText size={19} /> Account history</h2></div>
        {c.history.length === 0 ? <p className="muted">No admin actions on this account.</p> : <AuditList entries={c.history} />}
      </section>

      <ConfirmDialog
        open={dialog === "deactivate"}
        title="Deactivate this account?"
        confirmLabel="Deactivate"
        busy={busy}
        onCancel={() => setDialog("")}
        onConfirm={() => act(() => adminApi.setCustomerActive(c.id, false), "Account deactivated. They're signed out and can't sign in.")}
      >
        <p>{c.name || c.email} will be signed out and won't be able to sign in. Their parcels keep moving and can still be tracked by tracking number. You can reactivate the account later.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "delete"}
        title={c.openConsignments ? "This account can't be deleted yet" : "Delete this account?"}
        confirmLabel="Delete account"
        cancelLabel={c.openConsignments ? "Close" : "Go back"}
        busy={busy}
        onCancel={() => setDialog("")}
        onConfirm={c.openConsignments ? () => setDialog("") : () => act(() => adminApi.deleteCustomer(c.id), (res) => `Account deleted. ${res.data.parcelsKept} parcel records were kept.`)}
      >
        {c.openConsignments ? (
          <p>{c.openConsignments} of their parcels {c.openConsignments === 1 ? "is" : "are"} still in progress. Wait until {c.openConsignments === 1 ? "it is" : "they are"} delivered or cancelled, or deactivate the account instead.</p>
        ) : (
          <>
            <p>Their name, email, phone and sign-in details are permanently removed and the account can never sign in again.</p>
            <p>Their {c.consignments} parcel and {c.bookings} booking records are kept for delivery history. This can't be undone.</p>
          </>
        )}
      </ConfirmDialog>
    </PlatformShell>
  );
}
