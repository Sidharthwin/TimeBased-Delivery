import { Building2, CalendarCheck, Headset, LayoutDashboard, MapPinned, Package, ScrollText, Users } from "lucide-react";
import ConsoleShell from "../../components/ConsoleShell";

export const PLATFORM_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/agencies", label: "Agencies", icon: Building2 },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/consignments", label: "Consignments", icon: Package },
  { to: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { to: "/admin/support", label: "Support", icon: Headset },
  { to: "/admin/coverage", label: "PIN coverage", icon: MapPinned },
  { to: "/admin/audit", label: "Audit log", icon: ScrollText },
];

// Platform management console for OnTime platform admins.
export default function PlatformShell(props) {
  return <ConsoleShell nav={PLATFORM_NAV} homeTo="/admin" context="Platform admin" roleLabel="Platform admin" {...props} />;
}
