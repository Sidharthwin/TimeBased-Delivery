import React from "react";
import {
  Package,
  LayoutDashboard,
  Clock,
  MapPin,
  CalendarDays,
  User,
  Settings,
  HelpCircle,
  LogOut,
  Truck,
  Users,
  FileText,
  Search,
  CheckCircle2,
  CalendarCheck,
  Bookmark,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({
  activeTab = "overview",
  onTabChange = () => {},
  isOpen = false,
  onClose = () => {}
}) {
  const { user, role, logout } = useAuth();

  const getNavItems = () => {
    if (role === "ADMIN") {
      return [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "deliveries", label: "Deliveries", icon: Package },
        { id: "customers", label: "Customers", icon: Users },
        { id: "agents", label: "Delivery Agents", icon: Truck },
        { id: "slots", label: "Time Slots", icon: Clock },
        { id: "reports", label: "Reports", icon: FileText },
        { id: "settings", label: "Settings", icon: Settings }
      ];
    }

    if (role === "AGENT") {
      return [
        { id: "my_day", label: "My Day", icon: LayoutDashboard },
        { id: "assigned", label: "Assigned Deliveries", icon: Package, badge: "3" },
        { id: "schedule", label: "Schedule", icon: CalendarDays },
        { id: "history", label: "Delivery History", icon: CheckCircle2 },
        { id: "profile", label: "Profile", icon: User },
        { id: "help", label: "Help & Support", icon: HelpCircle }
      ];
    }

    // Default: CUSTOMER
    return [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "my_deliveries", label: "My Deliveries", icon: Package },
      { id: "book_delivery", label: "Book a Delivery", icon: CalendarCheck, isHighlight: true },
      { id: "track_parcel", label: "Track a Parcel", icon: Search },
      { id: "saved_addresses", label: "Saved Addresses", icon: Bookmark },
      { id: "support", label: "Help & Support", icon: HelpCircle }
    ];
  };

  const navItems = getNavItems();

  const handleItemClick = (id) => {
    onTabChange(id);
    if (window.innerWidth < 1024) {
      onClose();
    }
  };

  const roleLabels = {
    CUSTOMER: "Customer Account",
    AGENT: "Delivery Agent",
    ADMIN: "Operations Admin"
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(20, 36, 58, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 998
          }}
        />
      )}

      {/* Sidebar Container */}
      <aside
        style={{
          width: "260px",
          height: "100vh",
          position: "fixed",
          top: 0,
          left: 0,
          backgroundColor: "var(--color-bg-sidebar)",
          color: "var(--color-text-on-dark)",
          display: "flex",
          flexDirection: "column",
          zIndex: 999,
          borderRight: `1px solid var(--color-border)`,
          transform: isOpen ? "translateX(0)" : "translateX(0)",
          transition: "transform 0.25s ease"
        }}
        className={isOpen ? "sidebar-mobile-open" : "sidebar-desktop"}
      >
        {/* Brand Header */}
        <div
          style={{
            padding: "24px 20px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: `1px solid var(--color-border)`
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                backgroundColor: "var(--color-primary-blue)",
                display: "grid",
                placeItems: "center",
                color: "var(--color-text-on-dark)",
                boxShadow: "0 4px 12px rgba(40, 111, 232, 0.35)"
              }}
            >
              <Package size={22} />
            </div>
            <div>
              <div style={{ fontSize: "19px", fontWeight: "800", letterSpacing: "-0.5px" }}>
                Swift<span style={{ color: "#3B82F6" }}>Slot</span>
              </div>
              <div style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: 500 }}>
                {roleLabels[role] || "Portal"}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "var(--color-text-muted)",
              cursor: "pointer",
              padding: "4px",
              display: "none"
            }}
            className="mobile-close-btn"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation List */}
        <nav style={{ flex: 1, padding: "16px 12px", overflowY: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "11px 14px",
                    borderRadius: "10px",
                    fontSize: "14px",
                    fontWeight: isActive ? "700" : "500",
                    color: isActive ? "var(--color-text-on-dark)" : item.isHighlight ? "var(--color-accent-primary)" : "var(--color-text-on-dark)",
                    backgroundColor: isActive
                      ? "var(--color-accent-primary)"
                      : item.isHighlight
                      ? "rgba(40, 111, 232, 0.12)"
                      : "transparent",
                    transition: "all 0.15s ease",
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left"
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.06)";
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = item.isHighlight ? "rgba(40, 111, 232, 0.12)" : "transparent";
                    }
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <Icon size={18} color={isActive ? "var(--color-text-on-dark)" : item.isHighlight ? "#60A5FA" : "var(--color-text-muted)"} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      style={{
                        padding: "2px 7px",
                        borderRadius: "9999px",
                        fontSize: "11px",
                        fontWeight: "700",
                        backgroundColor: isActive ? "var(--color-text-on-dark)" : "var(--color-accent-primary)",
                        color: isActive ? "var(--color-accent-primary)" : "var(--color-text-on-dark)"
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Card & Logout */}
        <div style={{ padding: "16px 14px", borderTop: "1px solid #1E3452", backgroundColor: "#0F1A2A" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "50%",
                backgroundColor: "var(--color-primary-blue)",
                color: "var(--color-text-on-dark)",
                display: "grid",
                placeItems: "center",
                fontWeight: "700",
                fontSize: "14px"
              }}
            >
              {user?.avatar || user?.name?.charAt(0) || "U"}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-text-on-dark)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.name || "User"}
              </div>
              <div style={{ fontSize: "11px", color: "var(--color-text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user?.email}
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "9px 12px",
              borderRadius: "8px",
              backgroundColor: "rgba(217, 83, 79, 0.12)",
              color: "#F87171",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              border: "1px solid rgba(217, 83, 79, 0.25)",
              transition: "all 0.15s ease"
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(217, 83, 79, 0.22)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(217, 83, 79, 0.12)")}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <style>{`
        @media (max-width: 1023px) {
          aside.sidebar-desktop {
            transform: translateX(-100%);
          }
          aside.sidebar-mobile-open {
            transform: translateX(0) !important;
          }
          .mobile-close-btn {
            display: block !important;
          }
        }
      `}</style>
    </>
  );
}
