// One figure on a dashboard. `value` must come from real records; while
// loading it shows a dash, never a placeholder number.
export default function StatTile({ icon: Icon, label, hint, value, loading, tone = "" }) {
  return (
    <div className={`stat-card ${tone}`}>
      <span className="stat-icon"><Icon size={20} /></span>
      <strong>{loading ? "–" : value}</strong>
      <span className="stat-label">{label}</span>
      {hint && <small>{hint}</small>}
    </div>
  );
}
