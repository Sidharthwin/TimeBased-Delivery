import { Link } from "react-router-dom";
import {
  AlertTriangle, ArrowRight, Building2, Headset, CalendarCheck, CheckCircle2, CircleSlash, Package, PackageX, RefreshCw, ScrollText, Truck, UserCheck, Users,
} from "lucide-react";
import PlatformShell from "./PlatformShell";
import StatTile from "../../components/StatTile";
import { useApiData } from "../../hooks/useApiData";
import { adminApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";

export default function PlatformOverview() {
  const { data, loading, error, reload } = useApiData(() => adminApi.overview());
  const d = data;

  return (
    <PlatformShell
      title="Platform overview"
      subtitle="Every courier agency, customer and parcel on OnTime."
      actions={<button type="button" className="secondary-button compact" onClick={() => reload()} disabled={loading}><RefreshCw size={16} /> Refresh</button>}
    >
      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load the overview. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Agencies and customers" aria-busy={loading}>
            <StatTile icon={Building2} label="Courier agencies" hint={d ? `${d.agencies.active} active · ${d.agencies.inactive} inactive` : ""} value={d?.agencies.total} loading={loading} />
            <StatTile icon={Users} label="Customers" hint={d ? `${d.customers.active} active · ${d.customers.inactive} deactivated` : ""} value={d?.customers.total} loading={loading} />
            <StatTile icon={UserCheck} label="Active delivery workers" value={d?.workers.active} loading={loading} />
            <StatTile icon={CalendarCheck} label="Pending bookings" hint="Confirmed slots from today on" value={d?.bookings.pending} loading={loading} />
          </section>
          <section className="stat-grid" aria-label="Parcels" aria-busy={loading}>
            <StatTile icon={Package} label="Total consignments" hint={d ? `${d.consignments.inProgress} in progress` : ""} value={d?.consignments.total} loading={loading} />
            <StatTile icon={CheckCircle2} tone="green" label="Completed deliveries" value={d?.consignments.delivered} loading={loading} />
            <StatTile icon={PackageX} label="Failed deliveries" hint="Waiting for a retry" value={d?.consignments.failed} loading={loading} />
            <StatTile icon={CircleSlash} label="Cancelled" value={d?.consignments.cancelled} loading={loading} />
          </section>

          {!loading && (d.consignments.overdue > 0 || d.consignments.failed > 0 || d.agencies.withoutCoverage > 0 || d.support.platformOpen > 0) && (
            <section className="attention-list" aria-label="Needs attention">
              {d.support.platformOpen > 0 && (
                <Attention to="/admin/support?scope=platform" action="Answer requests" icon={Headset}
                  text={`${d.support.platformOpen} open ${d.support.platformOpen === 1 ? "request is" : "requests are"} waiting for OnTime support (${d.support.open} open across all agencies).`} />
              )}
              {d.consignments.overdue > 0 && (
                <Attention to="/admin/consignments?flag=overdue" action="View overdue" icon={Truck}
                  text={`${d.consignments.overdue} ${d.consignments.overdue === 1 ? "parcel's" : "parcels'"} booked delivery time has passed without a delivery.`} />
              )}
              {d.consignments.failed > 0 && (
                <Attention to="/admin/consignments?flag=failed" action="View failed" icon={PackageX}
                  text={`${d.consignments.failed} ${d.consignments.failed === 1 ? "parcel is" : "parcels are"} waiting for a retry after a failed delivery.`} />
              )}
              {d.agencies.withoutCoverage > 0 && (
                <Attention to="/admin/agencies?status=active" action="View agencies" icon={AlertTriangle}
                  text={`${d.agencies.withoutCoverage} active ${d.agencies.withoutCoverage === 1 ? "agency has" : "agencies have"} no PIN codes, so customers can't find ${d.agencies.withoutCoverage === 1 ? "it" : "them"}.`} />
              )}
            </section>
          )}

          <section className="panel" aria-labelledby="activity-title">
            <div className="panel-header">
              <h2 id="activity-title"><ScrollText size={19} /> Recent admin activity</h2>
              <Link to="/admin/audit" className="text-link">Full audit log <ArrowRight size={15} /></Link>
            </div>
            {loading ? <p className="muted">Loading…</p> : d.recentActivity.length === 0 ? (
              <p className="muted">No administrative changes recorded yet.</p>
            ) : (
              <AuditList entries={d.recentActivity} />
            )}
          </section>
        </>
      )}
    </PlatformShell>
  );
}

function Attention({ to, text, action, icon: Icon }) {
  return (
    <div className="attention-item">
      <Icon size={20} aria-hidden="true" />
      <p>{text}</p>
      <Link to={to} className="text-link">{action} <ArrowRight size={15} /></Link>
    </div>
  );
}

export function AuditList({ entries }) {
  return (
    <ol className="audit-list">
      {entries.map((e) => (
        <li key={e.id}>
          <span className="audit-action">{e.action.replace(/_/g, " ").toLowerCase()}</span>
          <p>{e.summary}</p>
          <small>{formatDateTime(e.createdAt)} · {e.actor?.name || e.actor?.email || "Removed user"} ({e.actorRole.replace(/_/g, " ").toLowerCase()})</small>
        </li>
      ))}
    </ol>
  );
}
