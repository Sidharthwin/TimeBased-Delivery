import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import CustomerShell from "./CustomerShell";
import ConfirmDialog from "../../components/ConfirmDialog";
import { ReplyForm, TicketBadge, TicketMessages } from "../../components/support/TicketThread";
import { useApiData } from "../../hooks/useApiData";
import { supportApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";
import { CATEGORY_LABELS, CUSTOMER_STATUS_LABELS } from "../../utils/support";

export default function SupportTicket() {
  const { id } = useParams();
  const location = useLocation();
  const { data: t, loading, error, reload } = useApiData(() => supportApi.getTicket(id), { key: id });
  const [notice, setNotice] = useState({ type: location.state?.flash ? "success" : "", text: location.state?.flash || "" });
  const [busy, setBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const back = <Link to="/customer/support" className="back-link"><ArrowLeft size={16} /> All requests</Link>;
  if (loading) return <CustomerShell>{back}<p className="muted">Loading…</p></CustomerShell>;
  if (error || !t) {
    return (
      <CustomerShell>
        {back}
        <div className="panel load-error" role="alert">
          <p>We couldn't load this request. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      </CustomerShell>
    );
  }

  async function send({ body }) {
    setBusy(true);
    setNotice({ type: "", text: "" });
    try {
      await supportApi.reply(t.id, body);
      reload({ quiet: true });
      return true;
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function close() {
    setBusy(true);
    try {
      await supportApi.close(t.id);
      setNotice({ type: "success", text: "Request closed. Open a new one any time." });
      reload({ quiet: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
      setConfirmClose(false);
    }
  }

  const team = t.agency?.name || "OnTime support";
  return (
    <CustomerShell>
      {back}
      <header className="dashboard-header">
        <div>
          <h1 className="ticket-title">{t.subject} <TicketBadge status={t.status} labels={CUSTOMER_STATUS_LABELS} /></h1>
          <p>
            {t.number} · {CATEGORY_LABELS[t.category]} · handled by <strong>{team}</strong>
            {t.consignment && <> · parcel <Link className="text-link" to={`/customer/consignments/${t.consignment.id}`}><code>{t.consignment.trackingNumber}</code></Link></>}
            {" "}· opened {formatDateTime(t.createdAt)}
          </p>
        </div>
        {t.status !== "CLOSED" && (
          <div className="dashboard-actions"><button type="button" className="secondary-button compact" onClick={() => setConfirmClose(true)}>Close request</button></div>
        )}
      </header>

      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}

      <section className="panel">
        <TicketMessages messages={t.messages} viewer="CUSTOMER" agencyName={t.agency?.name} />
        {t.status === "CLOSED" ? (
          <p className="ticket-closed">This request is closed. <Link to="/customer/support/new" className="text-link">Start a new request</Link> if you still need help.</p>
        ) : (
          <ReplyForm onSend={send} busy={busy} placeholder={`Write to ${team}…`} />
        )}
      </section>

      <ConfirmDialog
        open={confirmClose}
        title="Close this request?"
        confirmLabel="Close request"
        tone="primary"
        busy={busy}
        onCancel={() => setConfirmClose(false)}
        onConfirm={close}
      >
        <p>Close it if your problem is sorted. You won't be able to reply afterwards, but you can always open a new request.</p>
      </ConfirmDialog>
    </CustomerShell>
  );
}
