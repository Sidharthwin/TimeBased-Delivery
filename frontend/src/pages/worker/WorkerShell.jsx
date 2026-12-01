import { CheckCircle2, Truck } from "lucide-react";
import DashboardShell from "../../components/DashboardShell";

const WORKER_NAV = [
  { to: "/worker", label: "My deliveries", icon: Truck, end: true },
  { to: "/worker/done", label: "Done", icon: CheckCircle2 },
];

// Mobile-first frame for delivery workers: two big tabs and nothing else.
export default function WorkerShell(props) {
  return (
    <div className="worker-app">
      <DashboardShell nav={WORKER_NAV} {...props} />
    </div>
  );
}
