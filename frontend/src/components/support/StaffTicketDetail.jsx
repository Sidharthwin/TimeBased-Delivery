import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Info, RefreshCw } from "lucide-react";
import { ReplyForm, TicketBadge, TicketMessages } from "./TicketThread";
import { useApiData } from "../../hooks/useApiData";
import { STAFF_STATUS_LABELS, formatDateTime } from "../../utils/format";
import { CATEGORY_LABELS, PRIORITY_LABELS, TICKET_STATUS_LABELS } from "../../utils/support";

// One request, as agency customer care or OnTime platform support sees it.
// `Shell` is the console frame; `parcelPath(id)` links to the parcel in that
// console; `agentsApi` (agency only) lists who tickets can be assigned to.
export default function StaffTicketDetail({ api, Shell, basePath, parcelPath, agentsApi }) {
  const { id } = useParams();
  const ticket = useApiData(() => api.getTicket(id), { key: id });
  const agents = useApiData(() => (agentsApi ? agentsApi() : Promise.resolve({ data: [] })), { initial: [] });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const t = ticket.data;

  async function run(action, success) {
    setBusy(true);
    setNotice({ type: "", text: "" });
    try {
      await action();
      if (success) setNotice({ type: "success", text: success });
      ticket.reload({ quiet: true });
      return true;
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const back = <Link to={basePath} className="back-link"><ArrowLeft size={16} /> All requests</Link>;
  if (ticket.loading) return <Shell>{back}<p className="muted">Loading…</p></Shell>;
  if (ticket.error || !t) {
    return (
      <Shell>
        {back}
        <div className="panel load-error" role="alert">
          <p>We couldn't load this request. {ticket.error}</p>
          <button type="button" className="secondary-button compact" onClick={() => ticket.reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      </Shell>
    );
  }

  const canAct = t.canReply !== false;
  return (
    <Shell>
      {back}
      <header className="dashboard-header">
        <div>
          <h1 className="ticket-title">{t.subject} <TicketBadge status={t.status} /></h1>
          <p>{t.number} · {CATEGORY_LABELS[t.category]} · opened {formatDateTime(t.createdAt)}</p>
        </div>
      </header>

      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}
      {!canAct && (
        <div className="form-info" role="note"><Info size={16} /> This request belongs to <strong>{t.agency?.name}</strong>. Only that agency can reply or change it; you can read it here.</div>
      )}

      <div className="ticket-layout">
        <section className="panel">
          <TicketMessages messages={t.messages} viewer="STAFF" agencyName={t.agency?.name} />
          {!canAct ? null : t.status === "CLOSED" ? (
            <p className="ticket-closed">This request is closed. Re-open it from the side panel to reply.</p>
          ) : (
            <ReplyForm
              key={t.status}
              busy={busy}
              placeholder={`Reply to ${t.customer?.name || "the customer"}…`}
              statusOptions={["AWAITING_CUSTOMER", "IN_PROGRESS", "RESOLVED"]}
              defaultStatus="AWAITING_CUSTOMER"
              onSend={({ body, status }) => run(() => api.reply(t.id, { body, status }), "Reply sent.")}
            />
          )}
        </section>

        <aside className="panel ticket-side" aria-label="Request details">
          <dl className="detail-list">
            <div><dt>Customer</dt><dd>{t.customer?.name || "—"}<small>{t.customer?.email || "Account deleted"}</small></dd></div>
            <div><dt>Handled by</dt><dd>{t.agency?.name || "OnTime support"}</dd></div>
            {t.consignment && (
              <div>
                <dt>Parcel</dt>
                <dd>
                  {parcelPath ? <Link className="text-link" to={parcelPath(t.consignment.id)}><code>{t.consignment.trackingNumber}</code></Link> : <code>{t.consignment.trackingNumber}</code>}
                  <small>{STAFF_STATUS_LABELS[t.consignment.status]}</small>
                </dd>
              </div>
            )}
          </dl>

          {canAct && (
            <div className="ticket-controls">
              <label className="input-label" htmlFor="tk-status">Status</label>
              <div className="input-wrap select-wrap">
                <select id="tk-status" value={t.status} disabled={busy} onChange={(e) => run(() => api.update(t.id, { status: e.target.value }), "Status updated.")}>
                  {Object.entries(TICKET_STATUS_LABELS).map(([s, label]) => <option key={s} value={s}>{label}</option>)}
                </select>
              </div>
              <label className="input-label" htmlFor="tk-priority">Priority</label>
              <div className="input-wrap select-wrap">
                <select id="tk-priority" value={t.priority} disabled={busy} onChange={(e) => run(() => api.update(t.id, { priority: e.target.value }), "Priority updated.")}>
                  {Object.entries(PRIORITY_LABELS).map(([p, label]) => <option key={p} value={p}>{label}</option>)}
                </select>
              </div>
              {agentsApi && (
                <>
                  <label className="input-label" htmlFor="tk-assignee">Assigned to</label>
                  <div className="input-wrap select-wrap">
                    <select id="tk-assignee" value={t.assignedTo?.id || ""} disabled={busy || agents.loading} onChange={(e) => run(() => api.update(t.id, { assignedToId: e.target.value || null }), "Assignment updated.")}>
                      <option value="">Not assigned</option>
                      {agents.data.map((a) => <option key={a.id} value={a.id}>{a.name || a.email}</option>)}
                    </select>
                  </div>
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </Shell>
  );
}
