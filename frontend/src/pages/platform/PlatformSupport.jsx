import PlatformShell from "./PlatformShell";
import StaffTicketList from "../../components/support/StaffTicketList";
import { useApiData } from "../../hooks/useApiData";
import { adminApi, platformSupportApi } from "../../services/api";

// Every request on OnTime. Requests with no agency are OnTime's to answer.
export default function PlatformSupport() {
  const agencies = useApiData(() => adminApi.listAgencies(), { initial: [] });
  return (
    <PlatformShell title="Support" subtitle="All customer requests. You answer the ones addressed to OnTime support; agencies answer their own.">
      <StaffTicketList api={platformSupportApi} basePath="/admin/support" mode="platform" agencies={agencies.data} />
    </PlatformShell>
  );
}
