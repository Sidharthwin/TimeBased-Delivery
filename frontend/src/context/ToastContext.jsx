import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success", duration = 4000) => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg) => addToast(msg, "success"),
    error: (msg) => addToast(msg, "error"),
    warning: (msg) => addToast(msg, "warning"),
    info: (msg) => addToast(msg, "info")
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Floating Toast Notification Container */}
      <div
        style={{
          position: "fixed",
          top: "24px",
          right: "24px",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          maxWidth: "420px",
          width: "calc(100% - 48px)",
          pointerEvents: "none"
        }}
      >
        {toasts.map((t) => {
          let bg = "var(--color-bg-card-primary)";
          let border = "#23395B";
          let icon = <CheckCircle2 size={18} color="#169B62" />;

          if (t.type === "success") {
            bg = "var(--color-bg-sidebar)";
            border = "var(--color-border)";
            icon = <CheckCircle2 size={18} color="#169B62" />;
          } else if (t.type === "error") {
            bg = "#331616";
            border = "var(--color-error)";
            icon = <AlertCircle size={18} color="#D9534F" />;
          } else if (t.type === "warning") {
            bg = "#332412";
            border = "var(--color-warning)";
            icon = <AlertTriangle size={18} color="#E69A36" />;
          } else if (t.type === "info") {
            bg = "var(--color-bg-sidebar)";
            border = "var(--color-border)";
            icon = <Info size={18} color="#286FE8" />;
          }

          return (
            <div
              key={t.id}
              style={{
                pointerEvents: "auto",
                backgroundColor: bg,
                border: `1px solid ${border}`,
                borderRadius: "10px",
                padding: "12px 16px",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.25)",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                color: "#FFFFFF",
                fontSize: "14px",
                fontWeight: 500,
                lineHeight: "1.4",
                animation: "toastSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)"
              }}
            >
              <div style={{ flexShrink: 0 }}>{icon}</div>
              <div style={{ flex: 1 }}>{t.message}</div>
              <button
                onClick={() => removeToast(t.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "rgba(255, 255, 255, 0.6)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateY(-10px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
