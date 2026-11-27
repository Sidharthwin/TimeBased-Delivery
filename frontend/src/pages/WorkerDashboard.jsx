import DashboardShell from "../components/DashboardShell";

export default function WorkerDashboard() {
  return (
    <DashboardShell title="Delivery Worker Dashboard" subtitle="Your assigned consignments and delivery attempts.">
      <p className="dashboard-placeholder">Assignments and status updates arrive in Phase 4.</p>
    </DashboardShell>
  );
}
