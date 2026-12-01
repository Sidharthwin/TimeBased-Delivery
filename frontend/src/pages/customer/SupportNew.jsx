import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import CustomerShell from "./CustomerShell";
import { useApiData } from "../../hooks/useApiData";
import { customerApi, supportApi } from "../../services/api";
import { STAFF_STATUS_LABELS } from "../../utils/format";
import { CATEGORY_HINTS, CATEGORY_LABELS } from "../../utils/support";

// Start a request. Choosing a parcel routes it to that parcel's courier (the
// server decides); otherwise the customer may pick a courier or OnTime support.
export default function SupportNew() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const parcels = useApiData(() => customerApi.listConsignments(), { initial: [] });
  const agencies = useApiData(() => supportApi.agencies(), { initial: [] });
  const preset = params.get("consignment") || "";
  const [about, setAbout] = useState(preset ? "parcel" : "");
  const [consignmentId, setConsignmentId] = useState(preset);
  const [agencyId, setAgencyId] = useState("");
  const [category, setCategory] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const parcel = parcels.data.find((p) => p.id === consignmentId);
  const sendTo = about === "parcel" ? (parcel ? parcel.agency?.name : "") : agencies.data.find((a) => a.id === agencyId)?.name || "OnTime support";

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!about) return setError("Tell us whether this is about a parcel.");
    if (about === "parcel" && !consignmentId) return setError("Choose the parcel this is about.");
    if (!category) return setError("Choose what the problem is.");
    if (!subject.trim()) return setError("Add a short subject.");
    if (message.trim().length < 10) return setError("Describe the problem in a few words (at least 10 characters).");
    setBusy(true);
    try {
      const res = await supportApi.createTicket({
        category, subject: subject.trim(), message: message.trim(),
        ...(about === "parcel" ? { consignmentId } : agencyId ? { agencyId } : {}),
      });
      navigate(`/customer/support/${res.data.id}`, { replace: true, state: { flash: `Request ${res.data.number} sent to ${res.data.agency?.name || "OnTime support"}. Replies will appear here.` } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <CustomerShell title="New request" subtitle="Tell us what's wrong and we'll pass it to the right team.">
      <Link to="/customer/support" className="back-link"><ArrowLeft size={16} /> Help & customer care</Link>
      <form className="admin-form support-form" onSubmit={submit} noValidate>
        {error && <div className="form-error" role="alert">{error}</div>}

        <section className="panel">
          <fieldset className="choice-group">
            <legend className="form-heading">1. Is this about a parcel?</legend>
            <div className="choice-row">
              <label className={`choice-card${about === "parcel" ? " selected" : ""}`}>
                <input type="radio" name="about" checked={about === "parcel"} onChange={() => setAbout("parcel")} />
                <strong>Yes, a parcel</strong><small>It goes to that parcel's courier</small>
              </label>
              <label className={`choice-card${about === "other" ? " selected" : ""}`}>
                <input type="radio" name="about" checked={about === "other"} onChange={() => setAbout("other")} />
                <strong>No, something else</strong><small>A question for a courier or OnTime</small>
              </label>
            </div>
          </fieldset>

          {about === "parcel" && (
            parcels.loading ? <p className="muted">Loading your parcels…</p> : parcels.data.length === 0 ? (
              <p className="muted">You have no parcels yet. Choose “something else” instead.</p>
            ) : (
              <>
                <label className="input-label" htmlFor="s-parcel">Which parcel?</label>
                <div className="input-wrap select-wrap">
                  <select id="s-parcel" value={consignmentId} onChange={(e) => setConsignmentId(e.target.value)}>
                    <option value="">Choose a parcel…</option>
                    {parcels.data.map((p) => (
                      <option key={p.id} value={p.id}>{p.trackingNumber} · to {p.receiverName} · {STAFF_STATUS_LABELS[p.status]}</option>
                    ))}
                  </select>
                </div>
              </>
            )
          )}

          {about === "other" && (
            <>
              <label className="input-label" htmlFor="s-agency">Who should answer?</label>
              <div className="input-wrap select-wrap">
                <select id="s-agency" value={agencyId} onChange={(e) => setAgencyId(e.target.value)}>
                  <option value="">OnTime support</option>
                  {agencies.data.map((a) => <option key={a.id} value={a.id}>{a.name}{a.usedBefore ? " (you've used them)" : ""}</option>)}
                </select>
              </div>
            </>
          )}
          {sendTo && <p className="input-hint">This request will go to <strong>{sendTo}</strong>.</p>}
        </section>

        <section className="panel">
          <fieldset className="choice-group">
            <legend className="form-heading">2. What's the problem?</legend>
            <div className="category-grid">
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <label key={key} className={`choice-card${category === key ? " selected" : ""}`}>
                  <input type="radio" name="category" checked={category === key} onChange={() => setCategory(key)} />
                  <strong>{label}</strong><small>{CATEGORY_HINTS[key]}</small>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="panel">
          <h2 className="form-heading">3. Tell us more</h2>
          <label className="input-label" htmlFor="s-subject">Subject</label>
          <div className="input-wrap"><input id="s-subject" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Parcel not delivered in my slot" /></div>
          <label className="input-label" htmlFor="s-message">What happened?</label>
          <textarea id="s-message" className="support-textarea" rows={6} maxLength={4000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Include anything that will help: dates, times, what you expected." />
        </section>

        <div className="form-actions">
          <Link to="/customer/support" className="secondary-button compact">Cancel</Link>
          <button type="submit" className="primary-button compact" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
        </div>
      </form>
    </CustomerShell>
  );
}
