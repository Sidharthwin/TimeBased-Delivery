import React, { useState } from "react";
import Sidebar from "../components/common/Sidebar";
import Header from "../components/common/Header";

export default function WorkerLayout({
  activeTab,
  onTabChange,
  title = "Delivery Worker Workspace",
  subtitle = "Daily assigned parcel queue & status management",
  children
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F8FAFC", display: "flex" }}>
      <Sidebar
        activeTab={activeTab}
        onTabChange={onTabChange}
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          marginLeft: "260px",
          transition: "margin-left 0.25s ease"
        }}
        className="app-main-wrapper"
      >
        <Header
          title={title}
          subtitle={subtitle}
          onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
        />
        <main style={{ flex: 1, padding: "28px" }}>{children}</main>
      </div>

      <style>{`
        @media (max-width: 1023px) {
          .app-main-wrapper {
            margin-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
