import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import Brand from "./Brand";
import { useAuth } from "../auth/useAuth";

// Shared frame for the agency and platform-admin consoles: dark top bar, a
// section sidebar on desktop and a "Menu" sheet on phones.
// nav: [{ to, label, icon, end }]; `context` names the workspace (agency name,
// "Platform admin"); `roleLabel` sits under the user's name.
export default function ConsoleShell({ nav, homeTo, context, roleLabel, title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = nav.find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)));

  useEffect(() => setMenuOpen(false), [location.pathname]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app console-app">
      <header className="topbar">
        <div className="console-brand">
          <Brand to={homeTo} tone="light" />
          {context && <span className="console-context" title={context}>{context}</span>}
        </div>
        <div className="dashboard-user">
          <div className="dashboard-user-info">
            <strong>{user?.name || user?.email}</strong>
            {roleLabel && <small>{roleLabel}</small>}
          </div>
          <button type="button" className="dashboard-logout" onClick={handleLogout}>
            <LogOut size={17} /> <span>Log out</span>
          </button>
        </div>
      </header>

      <button
        type="button"
        className="console-menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="console-nav"
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
        <span>{current?.label || "Menu"}</span>
        <small>{menuOpen ? "Close" : "Sections"}</small>
      </button>

      <div className="console-layout">
        <nav id="console-nav" className={`console-nav${menuOpen ? " open" : ""}`} aria-label="Sections">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `console-nav-link${isActive ? " active" : ""}`}>
              <Icon size={19} /> {label}
            </NavLink>
          ))}
        </nav>

        <main className="console-main">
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
    </div>
  );
}
