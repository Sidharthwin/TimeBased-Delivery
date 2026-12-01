import { History, House, LifeBuoy, Package, PackagePlus, Search } from "lucide-react";
import DashboardShell from "../../components/DashboardShell";
import LocationBar from "../../components/location/LocationBar";

const CUSTOMER_NAV = [
  { to: "/customer", label: "Home", icon: House, end: true },
  { to: "/customer/consignments/new", label: "Book a parcel", icon: PackagePlus },
  { to: "/customer/parcels", label: "My parcels", icon: Package },
  { to: "/customer/bookings", label: "History", icon: History },
  { to: "/customer/track", label: "Track", icon: Search },
  { to: "/customer/support", label: "Help", icon: LifeBuoy },
];

export default function CustomerShell(props) {
  return <DashboardShell nav={CUSTOMER_NAV} banner={<LocationBar />} {...props} />;
}
