import { PackagePlus, Search, Truck } from "lucide-react";
import DashboardShell from "../../components/DashboardShell";
import LocationBar from "../../components/location/LocationBar";

const CUSTOMER_NAV = [
  { to: "/customer", label: "My deliveries", icon: Truck, end: true },
  { to: "/customer/consignments/new", label: "Book a delivery", icon: PackagePlus },
  { to: "/customer/track", label: "Track a parcel", icon: Search },
];

export default function CustomerShell(props) {
  return <DashboardShell nav={CUSTOMER_NAV} banner={<LocationBar />} {...props} />;
}
