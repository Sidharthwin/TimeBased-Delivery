import { Navigate, Route, Routes } from "react-router-dom";
import PlatformOverview from "./platform/PlatformOverview";
import PlatformAgencies from "./platform/PlatformAgencies";
import PlatformAgencyNew from "./platform/PlatformAgencyNew";
import PlatformAgencyDetail from "./platform/PlatformAgencyDetail";
import PlatformCustomers from "./platform/PlatformCustomers";
import PlatformCustomerDetail from "./platform/PlatformCustomerDetail";
import PlatformConsignments from "./platform/PlatformConsignments";
import PlatformBookings from "./platform/PlatformBookings";
import PlatformCoverage from "./platform/PlatformCoverage";
import PlatformAudit from "./platform/PlatformAudit";
import PlatformSupport from "./platform/PlatformSupport";
import PlatformSupportTicket from "./platform/PlatformSupportTicket";

// Platform admin console. Every endpoint behind it requires PLATFORM_ADMIN.
export default function AdminDashboard() {
  return (
    <Routes>
      <Route index element={<PlatformOverview />} />
      <Route path="agencies" element={<PlatformAgencies />} />
      <Route path="agencies/new" element={<PlatformAgencyNew />} />
      <Route path="agencies/:id" element={<PlatformAgencyDetail />} />
      <Route path="customers" element={<PlatformCustomers />} />
      <Route path="customers/:id" element={<PlatformCustomerDetail />} />
      <Route path="consignments" element={<PlatformConsignments />} />
      <Route path="bookings" element={<PlatformBookings />} />
      <Route path="coverage" element={<PlatformCoverage />} />
      <Route path="audit" element={<PlatformAudit />} />
      <Route path="support" element={<PlatformSupport />} />
      <Route path="support/:id" element={<PlatformSupportTicket />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
