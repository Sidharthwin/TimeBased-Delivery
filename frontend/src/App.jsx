import { Route, Routes } from "react-router-dom";
import { APP_ROLES } from "./auth/roles";
import { ProtectedRoute, PublicOnlyRoute, RoleRedirect } from "./routes/guards";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import CustomerDashboard from "./pages/CustomerDashboard";
import WorkerDashboard from "./pages/WorkerDashboard";
import AgencyDashboard from "./pages/AgencyDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";
import "./App.css";

export default function App() {
  return (
    <Routes>
      {/* Public: signed-in users are redirected to their dashboard */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>

      {/* Any signed-in user */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<RoleRedirect />} />
      </Route>

      {/* Role-specific areas */}
      <Route element={<ProtectedRoute allow={[APP_ROLES.CUSTOMER]} />}>
        <Route path="/customer/*" element={<CustomerDashboard />} />
      </Route>
      <Route element={<ProtectedRoute allow={[APP_ROLES.WORKER]} />}>
        <Route path="/worker/*" element={<WorkerDashboard />} />
      </Route>
      <Route element={<ProtectedRoute allow={[APP_ROLES.AGENCY]} />}>
        <Route path="/agency/*" element={<AgencyDashboard />} />
      </Route>
      <Route element={<ProtectedRoute allow={[APP_ROLES.ADMIN]} />}>
        <Route path="/admin/*" element={<AdminDashboard />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
