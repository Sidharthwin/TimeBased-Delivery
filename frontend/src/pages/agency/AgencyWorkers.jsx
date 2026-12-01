import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, RefreshCw, UserPlus, Users } from "lucide-react";
import AgencyShell from "./AgencyShell";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";
import { useAgencyContext } from "./agencyContext";

const ROLE_LABELS = { DELIVERY_WORKER: "Delivery worker", DISPATCHER: "Dispatcher" };

export default function AgencyWorkers() {
  const { isAdmin } = useAgencyContext();
  const team = useApiData(() => agencyApi.listEmployees(), { initial: [] });
  const assignments = useApiData(() => agencyApi.listAssignments({ active: "true" }), { initial: [] });
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [pending, setPending] = useState(null); // membership being deactivated
  const [busyId, setBusyId] = useState("");

  const byWorker = assignments.data.reduce((map, a) => map.set(a.employee.id, [...(map.get(a.employee.id) || []), a]), new Map());

  async function setActive(member, isActive) {
    setBusyId(member.id);
    setNotice({ type: "", text: "" });
    try {
      await agencyApi.setEmployeeActive(member.id, isActive);
      setNotice({ type: "success", text: `${member.user.name || member.user.email} ${isActive ? "can sign in again" : "can no longer sign in"}.` });
      team.reload({ quiet: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusyId("");
      setPending(null);
    }
  }

  const pendingLoad = pending ? (byWorker.get(pending.user.id) || []).length : 0;

  return (
    <AgencyShell title="Workers" subtitle="Your delivery workers and dispatchers, and what each is carrying now.">
      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}

      <div className={isAdmin ? "slots-layout" : ""}>
        <section className="panel" aria-labelledby="team-title">
          <div className="panel-header"><h2 id="team-title"><Users size={19} /> Team</h2></div>
          {team.error ? (
            <div className="load-error" role="alert">
              <p>We couldn't load your team. {team.error}</p>
              <button type="button" className="secondary-button compact" onClick={() => team.reload()}><RefreshCw size={16} /> Try again</button>
            </div>
          ) : team.loading ? (
            <p className="muted">Loading…</p>
          ) : team.data.length === 0 ? (
            <p className="muted">No team members yet.{isAdmin ? " Add your first delivery worker with the form." : ""}</p>
          ) : (
            <ul className="team-list">
              {team.data.map((m) => {
                const load = byWorker.get(m.user.id) || [];
                return (
                  <li key={m.id} className={`team-member${m.isActive ? "" : " inactive"}`}>
                    <div className="team-main">
                      <strong>{m.user.name || m.user.email}</strong>
                      <small>{m.user.email}</small>
                      <span className="team-tags">
                        <span className="status-badge tone-neutral">{ROLE_LABELS[m.role] || m.role}</span>
                        <span className={`status-badge ${m.isActive ? "tone-success" : "tone-muted"}`}>{m.isActive ? "Active" : "Deactivated"}</span>
                      </span>
                    </div>
                    {m.role === "DELIVERY_WORKER" && (
                      <div className="team-load">
                        <strong>{assignments.loading ? "–" : load.length}</strong>
                        <small>{load.length === 1 ? "parcel assigned" : "parcels assigned"}</small>
                        {load.length > 0 && (
                          <ul>
                            {load.slice(0, 4).map((a) => (
                              <li key={a.id}><Link to={`/agency/consignments/${a.consignment.id}`} className="text-link"><code>{a.consignment.trackingNumber}</code></Link></li>
                            ))}
                            {load.length > 4 && <li className="muted">and {load.length - 4} more</li>}
                          </ul>
                        )}
                      </div>
                    )}
                    {isAdmin && (
                      <div className="team-actions">
                        {m.isActive ? (
                          <button type="button" className="danger-button compact" disabled={busyId === m.id} onClick={() => setPending(m)}>Deactivate</button>
                        ) : (
                          <button type="button" className="secondary-button compact" disabled={busyId === m.id} onClick={() => setActive(m, true)}>Reactivate</button>
                        )}
                        <small className="muted">Added {formatDateTime(m.createdAt)}</small>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {isAdmin && <AddMemberForm onAdded={(text) => { setNotice({ type: "success", text }); team.reload({ quiet: true }); }} />}
      </div>

      <ConfirmDialog
        open={!!pending}
        title={`Deactivate ${pending?.user.name || pending?.user.email || ""}?`}
        confirmLabel="Deactivate"
        busy={busyId === pending?.id}
        onCancel={() => setPending(null)}
        onConfirm={() => setActive(pending, false)}
      >
        <p>They won't be able to sign in or receive new parcels. Their account and delivery history are kept, and you can reactivate them later.</p>
        {pendingLoad > 0 && (
          <p className="confirm-warning">
            They still have {pendingLoad} {pendingLoad === 1 ? "parcel" : "parcels"} assigned. Reassign {pendingLoad === 1 ? "it" : "them"} from the consignment page so nothing is missed.
          </p>
        )}
      </ConfirmDialog>
    </AgencyShell>
  );
}

function AddMemberForm({ onAdded }) {
  const empty = { name: "", email: "", password: "", role: "DELIVERY_WORKER" };
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Enter their full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Enter a valid email address.");
    if (form.password.length < 8) return setError("The temporary password must be at least 8 characters.");
    setBusy(true);
    try {
      await agencyApi.createEmployee({ ...form, name: form.name.trim(), email: form.email.trim() });
      onAdded(`${form.name.trim()} was added as a ${ROLE_LABELS[form.role].toLowerCase()}. Share the email and temporary password with them so they can sign in.`);
      setForm(empty);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="add-title">
      <div className="panel-header"><h2 id="add-title"><UserPlus size={19} /> Add a team member</h2></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={submit} noValidate>
        <label className="input-label" htmlFor="m-role">Role</label>
        <div className="input-wrap select-wrap">
          <select id="m-role" value={form.role} onChange={set("role")}>
            <option value="DELIVERY_WORKER">Delivery worker</option>
            <option value="DISPATCHER">Dispatcher</option>
          </select>
        </div>
        <label className="input-label" htmlFor="m-name">Full name</label>
        <div className="input-wrap"><input id="m-name" autoComplete="off" value={form.name} onChange={set("name")} /></div>
        <label className="input-label" htmlFor="m-email">Email</label>
        <div className="input-wrap"><input id="m-email" type="email" autoComplete="off" value={form.email} onChange={set("email")} /></div>
        <label className="input-label" htmlFor="m-password">Temporary password</label>
        <div className="input-wrap">
          <input id="m-password" type={show ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={set("password")} />
          <button type="button" className="eye-button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p className="input-hint">At least 8 characters. Dispatchers can manage parcels and assignments but not slots or the team.</p>
        <button type="submit" className="primary-button form-submit" disabled={busy}>{busy ? "Adding…" : "Add team member"}</button>
      </form>
    </section>
  );
}
