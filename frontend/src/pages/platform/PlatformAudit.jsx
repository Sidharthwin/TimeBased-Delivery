import { RefreshCw } from "lucide-react";
import PlatformShell from "./PlatformShell";
import Pager from "../../components/Pager";
import { AuditList } from "./PlatformOverview";
import { useApiData } from "../../hooks/useApiData";
import { useUrlFilters } from "../../hooks/useUrlFilters";
import { adminApi } from "../../services/api";

const TYPES = [
  { id: "", label: "Everything" },
  { id: "Agency", label: "Agencies" },
  { id: "Customer", label: "Customers" },
  { id: "AgencyUser", label: "Agency staff" },
];

// Who changed what, newest first. Entries are written by the backend in the
// same transaction as the change itself.
export default function PlatformAudit() {
  const [params, update] = useUrlFilters();
  const entityType = TYPES.some((t) => t.id === params.get("type")) ? params.get("type") : "";
  const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
  const { data, loading, error, reload } = useApiData(
    () => adminApi.auditLogs({ entityType: entityType || undefined, page }),
    { key: `${entityType}|${page}`, select: (res) => res, initial: null }
  );

  return (
    <PlatformShell title="Audit log" subtitle="Agency, customer and staff account changes, and who made them.">
      <div className="list-toolbar">
        <div className="filter-chips" role="group" aria-label="Show">
          {TYPES.map((t) => (
            <button key={t.label} type="button" aria-pressed={entityType === t.id} className={`filter-chip${entityType === t.id ? " active" : ""}`} onClick={() => update({ type: t.id, page: "" })}>{t.label}</button>
          ))}
        </div>
      </div>
      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load the audit log. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? <p className="muted">Loading…</p> : data.data.length === 0 ? (
          <p className="muted">Nothing recorded yet.</p>
        ) : (
          <>
            <AuditList entries={data.data} />
            <Pager pagination={data.pagination} noun="entry" plural="entries" onPage={(p) => update({ page: p > 1 ? String(p) : "" })} />
          </>
        )}
      </section>
    </PlatformShell>
  );
}
