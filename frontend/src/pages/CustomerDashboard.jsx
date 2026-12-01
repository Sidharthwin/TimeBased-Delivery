import { Route, Routes } from "react-router-dom";
import CustomerHome from "./customer/CustomerHome";
import ParcelsPage from "./customer/ParcelsPage";
import BookingHistoryPage from "./customer/BookingHistoryPage";
import Booking from "./Booking";
import ConsignmentDetail from "./customer/ConsignmentDetail";
import SlotSelection from "./SlotSelection";
import Tracking from "./Tracking";
import SupportPage from "./customer/SupportPage";
import SupportNew from "./customer/SupportNew";
import SupportTicket from "./customer/SupportTicket";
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
        <Route path="parcels" element={<ParcelsPage />} />
        <Route path="bookings" element={<BookingHistoryPage />} />
        <Route path="consignments/new" element={<Booking />} />
        <Route path="consignments/:id" element={<ConsignmentDetail />} />
        <Route path="consignments/:id/slots" element={<SlotSelection />} />
        <Route path="track" element={<Tracking />} />
        <Route path="support" element={<SupportPage />} />
        <Route path="support/new" element={<SupportNew />} />
        <Route path="support/:id" element={<SupportTicket />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <LocationPicker />
    </LocationProvider>
  );
}
