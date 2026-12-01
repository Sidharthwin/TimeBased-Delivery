import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, BarChart3, CalendarClock, CheckCircle2, MapPinned, Package, Pencil, Power, RefreshCw, ScrollText, Target, Trash2, Users,
} from "lucide-react";
import PlatformShell from "./PlatformShell";
import { AgencyLogo } from "./PlatformAgencies";
import { AuditList } from "./PlatformOverview";
import StatTile from "../../components/StatTile";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useApiData } from "../../hooks/useApiData";
import { adminApi } from "../../services/api";
import { STAFF_STATUS_LABELS, formatDateTime } from "../../utils/format";

const ROLE_LABELS = { AGENCY_ADMIN: "Agency admin", DISPATCHER: "Dispatcher", DELIVERY_WORKER: "Delivery worker" };
const percent = (rate) => (rate === null || rate === undefined ? "—" : `${Math.round(rate * 100)}%`);

export default function PlatformAgencyDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const agency = useApiData(() => adminApi.getAgency(id), { key: id });
  const history = useApiData(() => adminApi.auditLogs({ entityType: "Agency", entityId: id }), { key: id, initial: [] });
  const [notice, setNotice] = useState({ type: location.state?.flash ? "success" : "", text: location.state?.flash || "" });
  const [editing, setEditing] = useState(false);
  const [dialog, setDialog] = useState(""); // "deactivate" | "delete"
  const [busy, setBusy] = useState(false);
  const a = agency.data;

  async function act(action, success, after) {
    setBusy(true);
    setNotice({ type: "", text: "" });
    try {
      const res = await action();
      setDialog("");
      if (after) return after(res);
      setNotice({ type: "success", text: typeof success === "function" ? success(res) : success });
      agency.reload({ quiet: true });
      history.reload({ quiet: true });
    } catch (err) {
      setDialog("");
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  const back = <Link to="/admin/agencies" className="back-link"><ArrowLeft size={16} /> All agencies</Link>;
  if (agency.loading) return <PlatformShell>{back}<p className="muted">Loading agency…</p></PlatformShell>;
  if (agency.error || !a) {
    return (
      <PlatformShell>
        {back}
        <div className="panel load-error" role="alert">
          <p>We couldn't load this agency. {agency.error}</p>
          <button type="button" className="secondary-button compact" onClick={() => agency.reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      </PlatformShell>
    );
  }

  const perf = a.performance;
  return (
    <PlatformShell>
      {back}
      <header className="dashboard-header agency-detail-head">
        <div className="agency-title">
          <AgencyLogo agency={a} size={56} />
          <div>
            <h1>{a.name} <span className={`status-badge ${a.isActive ? "tone-success" : "tone-muted"}`}>{a.isActive ? "Active" : "Inactive"}</span></h1>
            <p>{a.slug} · added {formatDateTime(a.createdAt)}{!a.isActive && a.deactivatedAt ? ` · deactivated ${formatDateTime(a.deactivatedAt)}` : ""}</p>
          </div>
        </div>
        <div className="dashboard-actions action-row">
          <button type="button" className="secondary-button compact" onClick={() => setEditing((e) => !e)}><Pencil size={16} /> {editing ? "Close editor" : "Edit details"}</button>
          {a.isActive ? (
            <button type="button" className="danger-button compact" onClick={() => setDialog("deactivate")}><Power size={16} /> Deactivate</button>
          ) : (
            <button type="button" className="primary-button compact" disabled={busy} onClick={() => act(() => adminApi.setAgencyActive(a.id, true), `${a.name} is active again.`)}><Power size={16} /> Reactivate</button>
          )}
          <button type="button" className="danger-button compact" onClick={() => setDialog("delete")}><Trash2 size={16} /> Delete</button>
        </div>
      </header>

      {notice.text && <div className={notice.type === "error" ? "form-error" : "form-success"} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</div>}

      {editing && (
        <EditAgencyForm
          agency={a}
          busy={busy}
          onCancel={() => setEditing(false)}
          onSave={(fields) => act(() => adminApi.updateAgency(a.id, fields), "Agency details saved.", () => {
            setEditing(false);
            setNotice({ type: "success", text: "Agency details saved." });
            agency.reload({ quiet: true });
            history.reload({ quiet: true });
          })}
        />
      )}

      <section className="stat-grid" aria-label="Performance">
        <StatTile icon={Package} label="Parcels handled" hint={`${perf.openConsignments} in progress`} value={perf.totalConsignments} />
        <StatTile icon={CheckCircle2} tone="green" label="Delivered" value={perf.consignmentsByStatus.DELIVERED ?? 0} />
        <StatTile icon={Target} label="Delivery success rate" hint={`${perf.attempts.successful} of ${perf.attempts.successful + perf.attempts.failed} attempts`} value={percent(perf.attempts.successRate)} />
        <StatTile icon={CalendarClock} label="Upcoming slots" hint={`${a.slots.booked} booked of ${a.slots.capacity} open places`} value={a.slots.open} />
      </section>

      <div className="agency-detail-grid">
        <section className="panel" aria-labelledby="profile-title">
          <div className="panel-header"><h2 id="profile-title">Profile</h2></div>
          <dl className="detail-list">
            <div><dt>Description</dt><dd>{a.description || <span className="muted">Not set</span>}</dd></div>
            <div><dt>Contact</dt><dd>{[a.contactEmail, a.contactPhone].filter(Boolean).join(" · ") || <span className="muted">Not set</span>}</dd></div>
            <div><dt>Address</dt><dd>{a.address || <span className="muted">Not set</span>}</dd></div>
          </dl>
        </section>

        <section className="panel" aria-labelledby="staff-title">
          <div className="panel-header"><h2 id="staff-title"><Users size={19} /> Administrator & team</h2></div>
          <ul className="staff-list">
            {a.staff.map((m) => (
              <li key={m.id}>
                <span>{m.user.name || m.user.email}<small>{m.user.email}</small></span>
                <span className="status-badge tone-neutral">{ROLE_LABELS[m.role]}</span>
                {(!m.isActive || !m.user.isActive) && <span className="status-badge tone-muted">Inactive</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-labelledby="pins-title">
          <div className="panel-header"><h2 id="pins-title"><MapPinned size={19} /> PIN codes ({a.serviceAreas.length})</h2></div>
          {a.serviceAreas.length === 0 ? (
            <p className="form-error">No PIN codes yet, so customers can't choose this agency.</p>
          ) : (
            <ul className="pin-chips">
              {a.serviceAreas.map((s) => <li key={s.id} title={`${s.name}, ${s.city}, ${s.state}`}><strong>{s.postalCode}</strong> {s.name}</li>)}
            </ul>
          )}
          <AddPinForm onAdd={(area) => act(() => adminApi.addServiceArea(a.id, area), `PIN ${area.postalCode} added.`)} busy={busy} />
        </section>

        <section className="panel" aria-labelledby="status-title">
          <div className="panel-header"><h2 id="status-title"><BarChart3 size={19} /> Parcels by status</h2></div>
          {perf.totalConsignments === 0 ? <p className="muted">No parcels yet.</p> : (
            <ul className="status-counts">
              {Object.entries(STAFF_STATUS_LABELS).filter(([s]) => perf.consignmentsByStatus[s]).map(([s, label]) => (
                <li key={s}><span>{label}</span><strong>{perf.consignmentsByStatus[s]}</strong></li>
              ))}
            </ul>
          )}
          <Link to={`/admin/consignments?agencyId=${a.id}`} className="text-link">View this agency's parcels</Link>
        </section>
      </div>

      <section className="panel" aria-labelledby="agency-history">
        <div className="panel-header"><h2 id="agency-history"><ScrollText size={19} /> History</h2></div>
        {history.loading ? <p className="muted">Loading…</p> : history.data.length === 0 ? <p className="muted">No changes recorded.</p> : <AuditList entries={history.data} />}
      </section>

      <ConfirmDialog
        open={dialog === "deactivate"}
        title={`Deactivate ${a.name}?`}
        confirmLabel="Deactivate agency"
        busy={busy}
        onCancel={() => setDialog("")}
        onConfirm={() => act(() => adminApi.setAgencyActive(a.id, false), (res) => `${a.name} is deactivated.${res.openConsignments ? ` ${res.openConsignments} parcels were in progress.` : ""}`)}
      >
        <p>Customers will no longer see it or book new deliveries with it, and its staff won't be able to sign in.</p>
        {perf.openConsignments > 0 && (
          <p className="confirm-warning">{perf.openConsignments} {perf.openConsignments === 1 ? "parcel is" : "parcels are"} still in progress. Their customers can still track them, but the agency can't work on them until it's reactivated.</p>
        )}
        <p>All records are kept and you can reactivate it at any time.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "delete"}
        title={a.canDelete ? `Delete ${a.name} permanently?` : `${a.name} can't be deleted`}
        confirmLabel="Delete permanently"
        cancelLabel={a.canDelete ? "Go back" : "Close"}
        busy={busy}
        onCancel={() => setDialog("")}
        onConfirm={a.canDelete
          ? () => act(() => adminApi.deleteAgency(a.id), "", (res) => navigate("/admin/agencies", { replace: true, state: { flash: `${res.data.name} was deleted.` } }))
          : () => setDialog("")}
      >
        {a.canDelete ? (
          <p>The agency, its PIN codes and empty slots are removed. Its {a.staff.length} staff {a.staff.length === 1 ? "account is" : "accounts are"} deactivated. This can't be undone.</p>
        ) : (
          <p>It has {perf.totalConsignments} parcels and {perf.totalBookings} bookings on record. Deleting it would destroy that history, so OnTime only allows deactivating it.</p>
        )}
      </ConfirmDialog>
    </PlatformShell>
  );
}

function EditAgencyForm({ agency, busy, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: agency.name, description: agency.description || "", contactEmail: agency.contactEmail || "",
    contactPhone: agency.contactPhone || "", address: agency.address || "", logoUrl: agency.logoUrl || "",
  });
  const [error, setError] = useState("");
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <section className="panel admin-form">
      <h2 className="form-heading">Edit details</h2>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim()) return setError("The agency needs a name.");
          if (form.logoUrl.trim() && !/^https:\/\//i.test(form.logoUrl.trim())) return setError("The logo must be an https:// link.");
          setError("");
          onSave(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || (k === "name" ? v : null)])));
        }}
      >
        <label className="input-label" htmlFor="e-name">Agency name</label>
        <div className="input-wrap"><input id="e-name" value={form.name} onChange={set("name")} /></div>
        <label className="input-label" htmlFor="e-desc">Description</label>
        <div className="input-wrap"><input id="e-desc" value={form.description} onChange={set("description")} /></div>
        <div className="form-pair">
          <div>
            <label className="input-label" htmlFor="e-email">Contact email</label>
            <div className="input-wrap"><input id="e-email" type="email" value={form.contactEmail} onChange={set("contactEmail")} /></div>
          </div>
          <div>
            <label className="input-label" htmlFor="e-phone">Contact phone</label>
            <div className="input-wrap"><input id="e-phone" value={form.contactPhone} onChange={set("contactPhone")} /></div>
          </div>
        </div>
        <label className="input-label" htmlFor="e-address">Address</label>
        <div className="input-wrap"><input id="e-address" value={form.address} onChange={set("address")} /></div>
        <label className="input-label" htmlFor="e-logo">Logo link</label>
        <div className="input-wrap"><input id="e-logo" value={form.logoUrl} onChange={set("logoUrl")} placeholder="https://…" /></div>
        <div className="form-actions">
          <button type="button" className="secondary-button compact" onClick={onCancel}>Cancel</button>
          <button type="submit" className="primary-button compact" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </form>
    </section>
  );
}

function AddPinForm({ onAdd, busy }) {
  const [area, setArea] = useState({ postalCode: "", name: "", city: "", state: "" });
  const [error, setError] = useState("");
  const set = (field) => (e) => setArea((a) => ({ ...a, [field]: field === "postalCode" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value }));
  return (
    <form
      className="pin-add"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^[1-9]\d{5}$/.test(area.postalCode) || !area.name.trim() || !area.city.trim() || !area.state.trim()) return setError("Enter a 6-digit PIN, area, city and state.");
        setError("");
        onAdd({ ...area, name: area.name.trim(), city: area.city.trim(), state: area.state.trim() });
        setArea((a) => ({ ...a, postalCode: "", name: "" }));
      }}
    >
      <div className="area-row">
        <input aria-label="PIN code" inputMode="numeric" placeholder="PIN" value={area.postalCode} onChange={set("postalCode")} />
        <input aria-label="Area name" placeholder="Area" value={area.name} onChange={set("name")} />
        <input aria-label="City" placeholder="City" value={area.city} onChange={set("city")} />
        <input aria-label="State" placeholder="State" value={area.state} onChange={set("state")} />
        <button type="submit" className="secondary-button compact" disabled={busy}>Add</button>
      </div>
      {error && <p className="field-error">{error}</p>}
    </form>
  );
}
