import DashboardShell from "../components/DashboardShell";
import { useAuth } from "../auth/useAuth";

export default function AgencyDashboard() {
  const { user } = useAuth();
  const roleLabel = user?.agency?.role === "DISPATCHER" ? "Dispatcher" : "Agency Admin";

  return (
    <DashboardShell title="Agency Dashboard" subtitle={`Signed in as ${roleLabel}.`}>
      <p className="dashboard-placeholder">Slots, bookings and worker assignment arrive in Phase 5.</p>
    </DashboardShell>
  );
}
