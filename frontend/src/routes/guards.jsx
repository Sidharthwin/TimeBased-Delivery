import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

function FullPageLoader() {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader-spinner" />
      Loading your session…
    </div>
  );
}

// Only signed-in users may enter. When `allow` is given, the user's app role
// must be in it; otherwise they are sent to their own dashboard.
export function ProtectedRoute({ allow }) {
  const { isAuthenticated, isLoading, appRole, homePath } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allow && !allow.includes(appRole)) {
    return <Navigate to={homePath} replace />;
  }

  return <Outlet />;
}

// Login/signup screens: signed-in users go straight to their dashboard
// (or back to the page they originally tried to open).
export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading, homePath } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;

  if (isAuthenticated) {
    const from = location.state?.from?.pathname;
    return <Navigate to={from || homePath} replace />;
  }

  return <Outlet />;
}

// "/dashboard" sends each user to the dashboard for their role.
export function RoleRedirect() {
  const { isLoading, homePath } = useAuth();
  if (isLoading) return <FullPageLoader />;
  return <Navigate to={homePath} replace />;
}
