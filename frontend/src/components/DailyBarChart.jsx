import { useState } from "react";
import { formatSlotDate } from "../utils/format";

// Single-series daily bar chart: one hue, thin rounded bars on a quiet
// baseline, a value tooltip on hover/focus, and a table view of the same data.
// `series` is [{ date: "YYYY-MM-DD", count }].
export default function DailyBarChart({ title, series, unit }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...series.map((d) => d.count), 0);
  const total = series.reduce((sum, d) => sum + d.count, 0);
  const top = niceMax(max);
  const shown = active === null ? null : series[active];

  return (
    <figure className="bar-chart">
      <figcaption>
        <strong>{title}</strong>
        <span>{total} in {series.length} days</span>
      </figcaption>
      {total === 0 ? (
        <p className="muted chart-empty">Nothing recorded in this period.</p>
      ) : (
        <div className="bar-plot" onMouseLeave={() => setActive(null)}>
          <div className="bar-axis" aria-hidden="true">
            <span>{top}</span>
            <span>0</span>
          </div>
          <div className="bar-area">
            <span className="bar-grid" aria-hidden="true" />
            {series.map((d, i) => (
              <button
                key={d.date}
                type="button"
                className={`bar-col${active === i ? " active" : ""}`}
                aria-label={`${formatSlotDate(d.date, { day: "numeric", month: "short" })}: ${d.count} ${unit}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              >
                <span className="bar" style={{ height: `${top ? (d.count / top) * 100 : 0}%` }} />
              </button>
            ))}
            {shown && (
              <div className="bar-tip" role="status" style={{ left: `${((active + 0.5) / series.length) * 100}%` }}>
                <strong>{shown.count}</strong> {unit}
                <small>{formatSlotDate(shown.date, { weekday: "short", day: "numeric", month: "short" })}</small>
              </div>
            )}
          </div>
          <div className="bar-dates" aria-hidden="true">
            <span>{formatSlotDate(series[0].date, { day: "numeric", month: "short" })}</span>
            <span>{formatSlotDate(series[series.length - 1].date, { day: "numeric", month: "short" })}</span>
          </div>
        </div>
      )}
      <details className="chart-table">
        <summary>Show as table</summary>
        <table className="data-table">
          <thead><tr><th scope="col">Date</th><th scope="col">{unit[0].toUpperCase() + unit.slice(1)}</th></tr></thead>
          <tbody>
            {series.map((d) => (
              <tr key={d.date}><td>{formatSlotDate(d.date, { weekday: "short", day: "numeric", month: "short" })}</td><td>{d.count}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

// Round the axis top up to 1, 2, 5 or 10 × a power of ten.
function niceMax(value) {
  if (value <= 0) return 0;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((s) => s * power >= value);
  return step * power;
}
