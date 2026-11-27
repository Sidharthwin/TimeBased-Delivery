import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function AppLayout({
  title,
  subtitle,
  activeTab,
  onTabChange,
  children
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F6F8FC", display: "flex" }}>
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={onTabChange}
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          marginLeft: "260px",
          transition: "margin-left 0.25s ease"
        }}
        className="app-main-container"
      >
        <Header
          title={title}
          subtitle={subtitle}
          onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        <main style={{ flex: 1, padding: "28px" }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (max-width: 1023px) {
          .app-main-container {
            margin-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
