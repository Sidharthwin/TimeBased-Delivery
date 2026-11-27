import { useEffect, useState } from "react";
import { Building2, Plus, RefreshCw } from "lucide-react";
import DashboardShell from "../components/DashboardShell";
import { adminApi } from "../services/api";

const EMPTY_FORM = { name: "", slug: "", adminName: "", adminEmail: "", adminPassword: "" };

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatDate(value) {
  try {
    return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return value;
  }
}

// Platform admin: list courier agencies and create a new agency together with
// its first Agency Admin account (POST /api/agencies).
export default function AdminDashboard() {
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugEdited, setSlugEdited] = useState(false);
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminApi
      .listAgencies()
      .then((data) => {
        if (cancelled) return;
        setAgencies(data.data || []);
        setListError("");
      })
      .catch((err) => {
        if (!cancelled) setListError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  function update(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !slugEdited) next.slug = slugify(value);
      return next;
    });
    if (field === "slug") setSlugEdited(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setSuccess("");

    const { name, slug, adminName, adminEmail, adminPassword } = form;
    if (!name.trim() || !slug.trim() || !adminName.trim() || !adminEmail.trim() || !adminPassword) {
      setFormError("All fields are required.");
      return;
    }
    if (adminPassword.length < 8) {
      setFormError("The admin password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await adminApi.createAgency({
        name: name.trim(),
        slug: slugify(slug),
        admin: { name: adminName.trim(), email: adminEmail.trim(), password: adminPassword },
      });
      setSuccess(
        `${data.data.agency.name} created. ${data.data.admin.email} can now log in as its Agency Admin.`
      );
      setForm(EMPTY_FORM);
      setSlugEdited(false);
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell title="Platform Admin" subtitle="Create courier agencies and their first Agency Admin.">
      <div className="admin-grid">
        <section className="panel">
          <div className="panel-header">
            <h2><Plus size={18} /> New agency</h2>
          </div>

          {formError && <div className="form-error" role="alert">{formError}</div>}
          {success && <div className="form-success" role="status">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <fieldset className="form-section">
              <legend>Agency</legend>
              <label className="input-label" htmlFor="agency-name">Agency name</label>
              <div className="input-wrap">
                <input id="agency-name" value={form.name} placeholder="e.g. Metro Express"
                  onChange={(e) => update("name", e.target.value)} />
              </div>

              <label className="input-label" htmlFor="agency-slug">Slug</label>
              <div className="input-wrap">
                <input id="agency-slug" value={form.slug} placeholder="metro-express"
                  onChange={(e) => update("slug", e.target.value)} />
              </div>
              <p className="input-hint">Unique short name used in URLs. Lowercase letters, numbers and dashes.</p>
            </fieldset>

            <fieldset className="form-section">
              <legend>Agency Admin account</legend>
              <label className="input-label" htmlFor="admin-name">Full name</label>
              <div className="input-wrap">
                <input id="admin-name" value={form.adminName} autoComplete="off"
                  onChange={(e) => update("adminName", e.target.value)} />
              </div>

              <label className="input-label" htmlFor="admin-email">Email</label>
              <div className="input-wrap">
                <input id="admin-email" type="email" value={form.adminEmail} autoComplete="off"
                  onChange={(e) => update("adminEmail", e.target.value)} />
              </div>

              <label className="input-label" htmlFor="admin-password">Temporary password</label>
              <div className="input-wrap">
                <input id="admin-password" type="password" value={form.adminPassword} autoComplete="new-password"
                  placeholder="At least 8 characters"
                  onChange={(e) => update("adminPassword", e.target.value)} />
              </div>
            </fieldset>

            <button type="submit" className="primary-button form-submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create agency"}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2><Building2 size={18} /> Agencies</h2>
            <button type="button" className="icon-button" onClick={reload} disabled={loading} aria-label="Refresh">
              <RefreshCw size={16} />
            </button>
          </div>

          {listError && <div className="form-error" role="alert">{listError}</div>}

          {loading ? (
            <p className="muted">Loading agencies…</p>
          ) : agencies.length === 0 ? (
            <p className="muted">No agencies yet. Create the first one on the left.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Slug</th>
                    <th>Members</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {agencies.map((agency) => (
                    <tr key={agency.id}>
                      <td>{agency.name}</td>
                      <td><code>{agency.slug}</code></td>
                      <td>{agency._count?.userMemberships ?? "—"}</td>
                      <td>{formatDate(agency.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
