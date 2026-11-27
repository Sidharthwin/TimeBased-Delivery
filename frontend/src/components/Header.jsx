import React from "react";
import { Menu, LogOut, Bell, Shield, Truck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Header({
  title,
  subtitle,
  onToggleMobileSidebar = () => {}
}) {
  const { user, role, logout } = useAuth();

  const roleConfigs = {
    CUSTOMER: { label: "Customer", icon: User, color: "var(--color-accent-primary)", bg: "var(--color-bg-card-secondary)" },
    AGENT: { label: "Delivery Agent", icon: Truck, color: "var(--color-accent-primary)", bg: "var(--color-bg-card-secondary)" },
    ADMIN: { label: "Administrator", icon: Shield, color: "var(--color-accent-primary)", bg: "var(--color-bg-card-secondary)" }
  };

  const roleInfo = roleConfigs[role] || roleConfigs.CUSTOMER;
  const RoleIcon = roleInfo.icon;

  return (
    <header
      style={{
        height: "72px",
        backgroundColor: "var(--color-bg-navbar)",
        borderBottom: "1px solid var(--color-border)",
        padding: "0 28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "sticky",
        top: 0,
        zIndex: 100
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        {/* Mobile Hamburger */}
        <button
          onClick={onToggleMobileSidebar}
          aria-label="Toggle navigation menu"
          style={{
            display: "none",
            background: "none",
            border: "none",
            padding: "8px",
            color: "var(--color-text-primary)",
            cursor: "pointer",
            borderRadius: "8px"
          }}
          className="header-mobile-toggle"
        >
          <Menu size={22} />
        </button>

        <div>
          <h1
            style={{
              margin: 0,
              fontSize: "19px",
              fontWeight: "800",
              color: "var(--color-text-primary)",
              letterSpacing: "-0.3px"
            }}
          >
            {title}
          </h1>
          {subtitle && (
            <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        {/* Role Pill (Read-only, clearly communicating the active role) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "9999px",
            backgroundColor: roleInfo.bg,
            color: roleInfo.color,
            fontSize: "12px",
            fontWeight: "700"
          }}
        >
          <RoleIcon size={14} />
          <span>{roleInfo.label}</span>
        </div>

        {/* User Avatar */}
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            backgroundColor: "var(--color-bg-sidebar)",
            color: "var(--color-text-on-dark)",
            display: "grid",
            placeItems: "center",
            fontSize: "13px",
            fontWeight: "700"
          }}
          title={user?.name}
        >
          {user?.avatar || user?.name?.charAt(0) || "U"}
        </div>
      </div>

      <style>{`
        @media (max-width: 1023px) {
          .header-mobile-toggle {
            display: flex !important;
          }
        }
      `}</style>
    </header>
  );
}
