import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import PlatformShell from "./PlatformShell";
import { adminApi } from "../../services/api";

const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const emptyArea = { postalCode: "", name: "", city: "", state: "" };

// Register a courier company together with its first administrator and,
// optionally, the PIN codes it serves.
export default function PlatformAgencyNew() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", slug: "", description: "", contactEmail: "", contactPhone: "", address: "", logoUrl: "", isActive: true,
    adminName: "", adminEmail: "", adminPassword: "",
  });
  const [slugEdited, setSlugEdited] = useState(false);
  const [areas, setAreas] = useState([{ ...emptyArea }]);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => {
    const value = field === "isActive" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value, ...(field === "name" && !slugEdited ? { slug: slugify(value) } : {}) }));
  };
  const setArea = (i, field) => (e) => {
    const value = field === "postalCode" ? e.target.value.replace(/\D/g, "").slice(0, 6) : e.target.value;
    setAreas((list) => list.map((a, j) => (j === i ? { ...a, [field]: value } : a)));
  };

  async function submit(e) {
    e.preventDefault();
    setError("");
    const filled = areas.filter((a) => a.postalCode || a.name || a.city || a.state);
    if (!form.name.trim()) return setError("Enter the agency's name.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) return setError("The slug can use lowercase letters, numbers and dashes.");
    if (!form.adminName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.adminEmail.trim())) return setError("Enter the administrator's name and a valid email.");
    if (form.adminPassword.length < 8) return setError("The administrator's temporary password must be at least 8 characters.");
    const bad = filled.find((a) => !/^[1-9]\d{5}$/.test(a.postalCode) || !a.name.trim() || !a.city.trim() || !a.state.trim());
    if (bad) return setError("Each PIN code row needs a valid 6-digit PIN, area name, city and state (or leave the row empty).");

    setBusy(true);
    try {
      const optional = (v) => (v.trim() ? v.trim() : undefined);
      const res = await adminApi.createAgency({
        name: form.name.trim(), slug: form.slug, isActive: form.isActive,
        description: optional(form.description), contactEmail: optional(form.contactEmail), contactPhone: optional(form.contactPhone),
        address: optional(form.address), logoUrl: optional(form.logoUrl),
        admin: { name: form.adminName.trim(), email: form.adminEmail.trim(), password: form.adminPassword },
        serviceAreas: filled.map((a) => ({ postalCode: a.postalCode, name: a.name.trim(), city: a.city.trim(), state: a.state.trim() })),
      });
      navigate(`/admin/agencies/${res.data.id}`, { state: { flash: `${res.data.name} was added. Share the administrator's email and temporary password with them.` } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <PlatformShell>
      <Link to="/admin/agencies" className="back-link"><ArrowLeft size={16} /> All agencies</Link>
      <header className="dashboard-header"><div><h1>Add a courier agency</h1><p>Any courier company can be registered. Customers see it once it is active and has PIN codes.</p></div></header>

      <form className="admin-form" onSubmit={submit} noValidate>
        {error && <div className="form-error" role="alert">{error}</div>}

        <section className="panel">
          <h2 className="form-heading">Company</h2>
          <div className="form-pair">
            <div>
              <label className="input-label" htmlFor="ag-name">Agency name</label>
              <div className="input-wrap"><input id="ag-name" value={form.name} onChange={set("name")} /></div>
            </div>
            <div>
              <label className="input-label" htmlFor="ag-slug">Slug</label>
              <div className="input-wrap"><input id="ag-slug" value={form.slug} onChange={(e) => { setSlugEdited(true); setForm((f) => ({ ...f, slug: slugify(e.target.value) })); }} /></div>
              <p className="input-hint">Short unique id. It can't be changed later.</p>
            </div>
          </div>
          <label className="input-label" htmlFor="ag-desc">Description (optional)</label>
          <div className="input-wrap"><input id="ag-desc" maxLength={500} value={form.description} onChange={set("description")} /></div>
          <div className="form-pair">
            <div>
              <label className="input-label" htmlFor="ag-email">Contact email (optional)</label>
              <div className="input-wrap"><input id="ag-email" type="email" value={form.contactEmail} onChange={set("contactEmail")} /></div>
            </div>
            <div>
              <label className="input-label" htmlFor="ag-phone">Contact phone (optional)</label>
              <div className="input-wrap"><input id="ag-phone" inputMode="tel" value={form.contactPhone} onChange={set("contactPhone")} /></div>
            </div>
          </div>
          <label className="input-label" htmlFor="ag-address">Office address (optional)</label>
          <div className="input-wrap"><input id="ag-address" maxLength={300} value={form.address} onChange={set("address")} /></div>
          <label className="input-label" htmlFor="ag-logo">Logo link (optional)</label>
          <div className="input-wrap"><input id="ag-logo" placeholder="https://…" value={form.logoUrl} onChange={set("logoUrl")} /></div>
          <p className="input-hint">An https:// link to an image. Image upload isn't available yet.</p>
          <label className="check-row">
            <input type="checkbox" checked={form.isActive} onChange={set("isActive")} />
            Active straight away (customers can book once PIN codes are added)
          </label>
        </section>

        <section className="panel">
          <h2 className="form-heading">Administrator account</h2>
          <p className="muted">This person manages the agency's slots, parcels and team.</p>
          <div className="form-pair">
            <div>
              <label className="input-label" htmlFor="ad-name">Full name</label>
              <div className="input-wrap"><input id="ad-name" autoComplete="off" value={form.adminName} onChange={set("adminName")} /></div>
            </div>
            <div>
              <label className="input-label" htmlFor="ad-email">Email</label>
              <div className="input-wrap"><input id="ad-email" type="email" autoComplete="off" value={form.adminEmail} onChange={set("adminEmail")} /></div>
            </div>
          </div>
          <label className="input-label" htmlFor="ad-pw">Temporary password</label>
          <div className="input-wrap">
            <input id="ad-pw" type={showPw ? "text" : "password"} autoComplete="new-password" value={form.adminPassword} onChange={set("adminPassword")} />
            <button type="button" className="eye-button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </section>

        <section className="panel">
          <h2 className="form-heading">PIN codes served (optional)</h2>
          <p className="muted">Customers only see this agency when both their pickup and delivery PIN codes are listed. More can be added later.</p>
          <div className="area-rows">
            {areas.map((a, i) => (
              <fieldset key={i} className="area-row">
                <legend className="visually-hidden">PIN code {i + 1}</legend>
                <input aria-label="PIN code" inputMode="numeric" placeholder="PIN" value={a.postalCode} onChange={setArea(i, "postalCode")} />
                <input aria-label="Area name" placeholder="Area" value={a.name} onChange={setArea(i, "name")} />
                <input aria-label="City" placeholder="City" value={a.city} onChange={setArea(i, "city")} />
                <input aria-label="State" placeholder="State" value={a.state} onChange={setArea(i, "state")} />
                <button type="button" className="icon-button" aria-label={`Remove PIN code row ${i + 1}`} disabled={areas.length === 1} onClick={() => setAreas((list) => list.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
              </fieldset>
            ))}
          </div>
          <button type="button" className="secondary-button compact" onClick={() => setAreas((list) => [...list, { ...emptyArea, city: list[list.length - 1]?.city || "", state: list[list.length - 1]?.state || "" }])}>
            <Plus size={16} /> Another PIN code
          </button>
        </section>

        <div className="form-actions">
          <Link to="/admin/agencies" className="secondary-button compact">Cancel</Link>
          <button type="submit" className="primary-button compact" disabled={busy}>{busy ? "Creating…" : "Create agency"}</button>
        </div>
      </form>
    </PlatformShell>
  );
}
