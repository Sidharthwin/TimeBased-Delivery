import { useState } from "react";
import { Send } from "lucide-react";
import { formatDateTime } from "../../utils/format";
import { TICKET_STATUS_LABELS, TICKET_TONES } from "../../utils/support";

export function TicketBadge({ status, labels = TICKET_STATUS_LABELS }) {
  return <span className={`status-badge ${TICKET_TONES[status] || "tone-neutral"}`}>{labels[status] || status}</span>;
}

// The conversation. `viewer` ("CUSTOMER" | "STAFF") decides which side is
// "mine" (right-aligned). System notes are centred.
export function TicketMessages({ messages, viewer, agencyName }) {
  const mine = (m) => (viewer === "CUSTOMER" ? m.authorSide === "CUSTOMER" : m.authorSide !== "CUSTOMER" && m.authorSide !== "SYSTEM");
  const who = (m) => {
    if (m.authorSide === "CUSTOMER") return m.authorName || "Customer";
    const team = m.authorSide === "PLATFORM" ? "OnTime support" : agencyName || "Courier support";
    return m.authorName ? `${m.authorName} · ${team}` : team;
  };
  return (
    <ol className="ticket-thread" aria-label="Conversation">
      {messages.map((m) => (
        m.authorSide === "SYSTEM" ? (
          <li key={m.id} className="ticket-note">{m.body} <time>{formatDateTime(m.createdAt)}</time></li>
        ) : (
          <li key={m.id} className={`ticket-msg ${mine(m) ? "mine" : "theirs"}`}>
            <div className="ticket-bubble">
              <p className="ticket-who">{who(m)}</p>
              <p className="ticket-body">{m.body}</p>
              <time>{formatDateTime(m.createdAt)}</time>
            </div>
          </li>
        )
      ))}
    </ol>
  );
}

// Reply box. `statusOptions` (staff only) adds a "mark as" choice.
export function ReplyForm({ onSend, busy, placeholder = "Write your reply…", statusOptions, defaultStatus, submitLabel = "Send reply" }) {
  const [body, setBody] = useState("");
  const [status, setStatus] = useState(defaultStatus);
  const [error, setError] = useState("");
  return (
    <form
      className="reply-form"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (!body.trim()) return setError("Write a message first.");
        setError("");
        const ok = await onSend({ body: body.trim(), status });
        if (ok) setBody("");
      }}
    >
      <label className="visually-hidden" htmlFor="reply-body">Your reply</label>
      <textarea id="reply-body" rows={4} maxLength={4000} value={body} placeholder={placeholder} onChange={(e) => setBody(e.target.value)} />
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="reply-actions">
        {statusOptions && (
          <label className="reply-status">
            <span>Then mark as</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {statusOptions.map((s) => <option key={s} value={s}>{TICKET_STATUS_LABELS[s]}</option>)}
            </select>
          </label>
        )}
        <button type="submit" className="primary-button compact" disabled={busy}><Send size={16} /> {busy ? "Sending…" : submitLabel}</button>
      </div>
    </form>
  );
}
