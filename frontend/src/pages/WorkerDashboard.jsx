import { Navigate, Route, Routes } from "react-router-dom";
import WorkerHome from "./worker/WorkerHome";
import WorkerDelivery from "./worker/WorkerDelivery";
import WorkerDone from "./worker/WorkerDone";

// Delivery worker area. The backend only returns parcels actively assigned to
// the signed-in worker within their agency.
export default function WorkerDashboard() {
  return (
    <Routes>
      <Route index element={<WorkerHome />} />
      <Route path="deliveries/:id" element={<WorkerDelivery />} />
      <Route path="done" element={<WorkerDone />} />
      <Route path="*" element={<Navigate to="/worker" replace />} />
    </Routes>
  );
}
