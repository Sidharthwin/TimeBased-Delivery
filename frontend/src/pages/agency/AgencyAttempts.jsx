import { Link, useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import AgencyShell from "./AgencyShell";
import { useApiData } from "../../hooks/useApiData";
import { agencyApi } from "../../services/api";
import { formatDateTime } from "../../utils/format";
import { localToday } from "./agencyContext";

// Every delivery attempt your workers recorded, newest first.
export default function AgencyAttempts() {
  const [params, setParams] = useSearchParams();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") ? params.get("date") : "";
  const { data, loading, error, reload } = useApiData(() => agencyApi.listAttempts({ date: date || undefined }), { key: date, initial: [] });
  const failed = data.filter((a) => a.status === "FAILED").length;
  const setDate = (value) => setParams(value ? { date: value } : {}, { replace: true });

  return (
    <AgencyShell title="Delivery attempts" subtitle="What happened at the door, as recorded by your workers.">
      <div className="list-toolbar">
        <p className="muted">
          {loading ? "" : `${data.length} ${data.length === 1 ? "attempt" : "attempts"}${failed ? `, ${failed} failed` : ""}${date ? ` on ${date}` : ""}`}
        </p>
        <div className="toolbar-fields">
          <label className="input-label inline-label" htmlFor="attempt-date">Date</label>
          <div className="input-wrap date-wrap">
            <input id="attempt-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {date ? (
            <button type="button" className="secondary-button compact" onClick={() => setDate("")}>All dates</button>
          ) : (
            <button type="button" className="secondary-button compact" onClick={() => setDate(localToday())}>Today</button>
          )}
        </div>
      </div>

      <section className="panel">
        {error ? (
          <div className="load-error" role="alert">
            <p>We couldn't load delivery attempts. {error}</p>
            <button type="button" className="secondary-button compact" onClick={() => reload()}><RefreshCw size={16} /> Try again</button>
          </div>
        ) : loading ? (
          <p className="muted">Loading…</p>
        ) : data.length === 0 ? (
          <p className="muted">{date ? "No delivery attempts on this date." : "No delivery attempts recorded yet."}</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Parcel</th>
                  <th scope="col">Worker</th>
                  <th scope="col">Outcome</th>
                  <th scope="col">Reason / notes</th>
                </tr>
              </thead>
              <tbody>
                {data.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDateTime(a.attemptedAt)}</td>
                    <td><Link to={`/agency/consignments/${a.consignmentId}`} className="row-link"><code>{a.consignment?.trackingNumber}</code></Link></td>
                    <td>{a.worker?.name || "—"}</td>
                    <td>
                      <span className={`status-badge ${a.status === "SUCCESSFUL" ? "tone-success" : "tone-danger"}`}>
                        {a.status === "SUCCESSFUL" ? "Delivered" : "Failed"}
                      </span>
                    </td>
                    <td className="wrap-cell">{[a.failureReason, a.notes].filter(Boolean).join(" — ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AgencyShell>
  );
}
