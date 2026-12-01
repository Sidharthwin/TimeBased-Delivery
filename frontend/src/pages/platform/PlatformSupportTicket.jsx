import PlatformShell from "./PlatformShell";
import StaffTicketDetail from "../../components/support/StaffTicketDetail";
import { platformSupportApi } from "../../services/api";

export default function PlatformSupportTicket() {
  return <StaffTicketDetail api={platformSupportApi} Shell={PlatformShell} basePath="/admin/support" />;
}
