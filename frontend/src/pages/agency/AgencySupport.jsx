import AgencyShell from "./AgencyShell";
import StaffTicketList from "../../components/support/StaffTicketList";
import { agencySupportApi } from "../../services/api";

// Requests customers raised about this agency's parcels (or addressed to it).
export default function AgencySupport() {
  return (
    <AgencyShell title="Customer care" subtitle="Requests from your customers. Rows where the customer wrote last are highlighted.">
      <StaffTicketList api={agencySupportApi} basePath="/agency/support" mode="agency" />
    </AgencyShell>
  );
}
