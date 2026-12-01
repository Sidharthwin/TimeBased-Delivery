import AgencyShell from "./AgencyShell";
import StaffTicketDetail from "../../components/support/StaffTicketDetail";
import { agencySupportApi } from "../../services/api";

export default function AgencySupportTicket() {
  return (
    <StaffTicketDetail
      api={agencySupportApi}
      Shell={AgencyShell}
      basePath="/agency/support"
      parcelPath={(id) => `/agency/consignments/${id}`}
      agentsApi={agencySupportApi.agents}
    />
  );
}
