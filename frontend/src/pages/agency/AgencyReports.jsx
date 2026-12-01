import { useSearchParams } from "react-router-dom";
import { CalendarCheck, CheckCircle2, PackageX, RefreshCw, Users } from "lucide-react";
import AgencyShell from "./AgencyShell";
import StatTile from "../../components/StatTile";
import DailyBarChart from "../../components/DailyBarChart";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { formatSlotDate } from "../../utils/format";
import { localToday } from "./agencyContext";

const RANGES = [7, 14, 30];
const percent = (rate) => (rate === null || rate === undefined ? "—" : `${Math.round(rate * 100)}%`);

// Operational reports. Every number is counted from the agency's own records
// for the chosen period; rates show "—" when there is nothing to measure yet.
export default function AgencyReports() {
  const [params, setParams] = useSearchParams();
  const days = RANGES.includes(Number(params.get("days"))) ? Number(params.get("days")) : 14;
  const today = localToday();
  const { data, loading, error, reload } = useApiData(() => agencyApi.reports({ days, date: today }), { key: String(days) });

  return (
    <AgencyShell
      title="Reports"
      subtitle={data ? `${formatSlotDate(data.from, { day: "numeric", month: "short" })} – ${formatSlotDate(data.to, { day: "numeric", month: "short", year: "numeric" })}` : "Delivery performance from your own records."}
      actions={
        <div className="filter-chips" role="group" aria-label="Period">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={r === days} className={`filter-chip${r === days ? " active" : ""}`} onClick={() => setParams(r === 14 ? {} : { days: String(r) }, { replace: true })}>
              Last {r} days
            </button>
          ))}
        </div>
      }
    >
      {error ? (
        <div className="panel load-error" role="alert">
          <p>We couldn't load reports. {error}</p>
          <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
        </div>
      ) : (
        <>
          <section className="stat-grid" aria-label="Period summary" aria-busy={loading}>
            <StatTile
              icon={CheckCircle2}
              tone="green"
              label="Delivery success rate"
              hint={data ? `${data.attempts.successful} of ${data.attempts.successful + data.attempts.failed} attempts` : ""}
              value={percent(data?.attempts.successRate)}
              loading={loading}
            />
            <StatTile icon={PackageX} label="Failed attempts" value={data?.attempts.failed} loading={loading} />
            <StatTile
              icon={CalendarCheck}
              label="Slot utilisation"
              hint={data ? `${data.slotUtilisation.booked} booked of ${data.slotUtilisation.capacity} places` : ""}
              value={percent(data?.slotUtilisation.rate)}
              loading={loading}
            />
            <StatTile icon={Users} label="Active workers" value={data?.workers.filter((w) => w.isActive).length} loading={loading} />
          </section>

          {loading ? (
            <p className="muted">Loading…</p>
          ) : (
            <>
              <div className="chart-grid">
                <section className="panel"><DailyBarChart title="Parcels delivered per day" series={data.deliveredPerDay} unit="delivered" /></section>
                <section className="panel"><DailyBarChart title="Slot bookings made per day" series={data.bookingsPerDay} unit="bookings" /></section>
              </div>

              <section className="panel" aria-labelledby="workload-title">
                <div className="panel-header"><h2 id="workload-title"><Users size={19} /> Workload by worker</h2></div>
                {data.workers.length === 0 ? (
                  <p className="muted">No delivery workers yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Worker</th>
                          <th scope="col">Assigned now</th>
                          <th scope="col">Delivered</th>
                          <th scope="col">Failed</th>
                          <th scope="col">Success rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.workers.map((w) => (
                          <tr key={w.id}>
                            <td>{w.name || w.email}{!w.isActive && <small>Deactivated</small>}</td>
                            <td>{w.activeAssignments}</td>
                            <td>{w.successful}</td>
                            <td>{w.failed}</td>
                            <td>{percent(w.successful + w.failed ? w.successful / (w.successful + w.failed) : null)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="input-hint">Delivered, failed and rates cover the chosen period. "Assigned now" is the current load.</p>
              </section>
            </>
          )}
        </>
      )}
    </AgencyShell>
  );
}
