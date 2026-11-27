import { Route, Routes } from "react-router-dom";
import CustomerHome from "./customer/CustomerHome";
import Booking from "./Booking";
import ConsignmentDetail from "./customer/ConsignmentDetail";
import SlotSelection from "./SlotSelection";
import Tracking from "./Tracking";
import NotFound from "./NotFound";
import { LocationProvider } from "../location/LocationContext";
import LocationPicker from "../components/location/LocationPicker";

// Customer area (/customer/*): consignments, delivery-slot booking and tracking.
// The saved location (and its picker dialog) is shared by every customer page.
export default function CustomerDashboard() {
  return (
    <LocationProvider>
      <Routes>
        <Route index element={<CustomerHome />} />
        <Route path="consignments/new" element={<Booking />} />
        <Route path="consignments/:id" element={<ConsignmentDetail />} />
        <Route path="consignments/:id/slots" element={<SlotSelection />} />
        <Route path="track" element={<Tracking />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <LocationPicker />
    </LocationProvider>
  );
}
