import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function CustomerLayout({
  activeTab,
  onTabChange,
  title = "Customer Portal",
  subtitle = "Guaranteed 2-hour customized time-slot delivery management",
  children
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F6F8FC", display: "flex" }}>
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
