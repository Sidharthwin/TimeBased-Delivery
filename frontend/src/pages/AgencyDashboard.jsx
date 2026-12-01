import { useMemo } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { useApiData } from "../hooks/useApiData";
import { agencyApi } from "../services/api";
import { AgencyContext, localToday } from "./agency/agencyContext";
import AgencyOverview from "./agency/AgencyOverview";
import AgencyConsignments from "./agency/AgencyConsignments";
import AgencyConsignmentDetail from "./agency/AgencyConsignmentDetail";
import AgencyBookings from "./agency/AgencyBookings";
import AgencySlots from "./agency/AgencySlots";
import AgencyWorkers from "./agency/AgencyWorkers";
import AgencyAttempts from "./agency/AgencyAttempts";
import AgencyServiceAreas from "./agency/AgencyServiceAreas";
import AgencyReports from "./agency/AgencyReports";
import AgencySupport from "./agency/AgencySupport";
import AgencySupportTicket from "./agency/AgencySupportTicket";

// Agency admin / dispatcher console. Every request is scoped by the backend to
// the agency in the signed-in token; the role only decides which controls show.
export default function AgencyDashboard() {
  const { user } = useAuth();
  const role = user?.agency?.role;
  const isAdmin = role === "AGENCY_ADMIN";
  // The login response has no agency name, so read it once from the overview.
  const info = useApiData(() => agencyApi.overview({ date: localToday() }), { select: (res) => res?.data?.agency });
  const value = useMemo(() => ({ agency: info.data, role, isAdmin }), [info.data, role, isAdmin]);

  return (
    <AgencyContext.Provider value={value}>
      <Routes>
        <Route index element={<AgencyOverview />} />
        <Route path="consignments" element={<AgencyConsignments />} />
        <Route path="consignments/:id" element={<AgencyConsignmentDetail />} />
        <Route path="bookings" element={<AgencyBookings />} />
        <Route path="slots" element={<AgencySlots />} />
        <Route path="workers" element={<AgencyWorkers />} />
        <Route path="attempts" element={<AgencyAttempts />} />
        <Route path="service-areas" element={isAdmin ? <AgencyServiceAreas /> : <Navigate to="/agency" replace />} />
        <Route path="reports" element={<AgencyReports />} />
        <Route path="support" element={<AgencySupport />} />
        <Route path="support/:id" element={<AgencySupportTicket />} />
        <Route path="*" element={<Navigate to="/agency" replace />} />
      </Routes>
    </AgencyContext.Provider>
  );
}
