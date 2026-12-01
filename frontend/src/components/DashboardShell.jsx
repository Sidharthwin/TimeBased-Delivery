import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import Brand from "./Brand";

// Shared frame for the role dashboards: header with user info and logout.
// `nav` is an optional list of { to, label, icon, end } section links.
// `actions` renders on the right of the page header; `banner` sits under the tabs.
export default function DashboardShell({ title, subtitle, nav, actions, banner, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app dashboard">
      <header className="topbar">
        <Brand to="/dashboard" tone="light" />

        <div className="dashboard-user">
          <div className="dashboard-user-info">
            <strong>{user?.name || user?.email || "Signed in"}</strong>
            {user?.email && user?.name && <small>{user.email}</small>}
          </div>
          <button type="button" className="dashboard-logout" onClick={handleLogout}>
            <LogOut size={17} /> Log out
          </button>
        </div>
      </header>

      {nav?.length > 0 && (
        <nav className="subnav" aria-label="Sections">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `subnav-link${isActive ? " active" : ""}`}>
              {Icon && <Icon size={18} />} {label}
            </NavLink>
          ))}
        </nav>
      )}

      {banner}

      <main className="dashboard-main">
        {title && (
          <header className="dashboard-header">
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className="dashboard-actions">{actions}</div>}
          </header>
        )}
        {children}
      </main>
    </div>
  );
}
