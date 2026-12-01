import {
  BarChart3, CalendarCheck, CalendarClock, ClipboardList, Headset, LayoutDashboard, MapPinned, Package, Users,
} from "lucide-react";
import ConsoleShell from "../../components/ConsoleShell";
import { useAgencyContext } from "./agencyContext";

export const AGENCY_NAV = [
  { to: "/agency", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/agency/consignments", label: "Consignments", icon: Package },
  { to: "/agency/bookings", label: "Bookings", icon: CalendarCheck },
  { to: "/agency/slots", label: "Delivery slots", icon: CalendarClock },
  { to: "/agency/workers", label: "Workers", icon: Users },
  { to: "/agency/attempts", label: "Delivery attempts", icon: ClipboardList },
  { to: "/agency/support", label: "Customer care", icon: Headset },
  { to: "/agency/service-areas", label: "Service areas", icon: MapPinned, adminOnly: true },
  { to: "/agency/reports", label: "Reports", icon: BarChart3 },
];

// Agency operations console. Dispatchers don't see admin-only sections.
export default function AgencyShell(props) {
  const { agency, isAdmin } = useAgencyContext();
  return (
    <ConsoleShell
      nav={AGENCY_NAV.filter((item) => isAdmin || !item.adminOnly)}
      homeTo="/agency"
      context={agency?.name}
      roleLabel={isAdmin ? "Agency admin" : "Dispatcher"}
      {...props}
    />
  );
}
