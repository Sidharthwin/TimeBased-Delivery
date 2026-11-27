import React from "react";
import { PackageOpen } from "lucide-react";

/**
 * EmptyState component displays a friendly placeholder when there is no data.
 * It now uses the design‑system CSS variables for colours and includes a subtle
 * fade‑in animation that respects `prefers‑reduced‑motion`.
 */
export default function EmptyState({
  icon: Icon = PackageOpen,
  title = "No items to display",
  description = "There are no records matching your criteria.",
  actionLabel,
  onAction,
}) {
  return (
    <div
      className="empty-state"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "48px 24px",
        backgroundColor: "var(--color-bg-card)",
        borderRadius: "16px",
        border: "1px dashed var(--color-border)",
      }}
    >
      <div
        style={{
          width: "56px",
          height: "56px",
          borderRadius: "14px",
          backgroundColor: "var(--color-bg-main)",
          color: "var(--color-accent-primary)",
          display: "grid",
          placeItems: "center",
          marginBottom: "16px",
        }}
      >
        <Icon size={28} />
      </div>

      <h4
        style={{
          fontSize: "17px",
          fontWeight: "700",
          color: "var(--color-text-main)",
          marginBottom: "6px",
        }}
      >
        {title}
      </h4>

      <p
        style={{
          fontSize: "14px",
          color: "var(--color-text-secondary)",
          maxWidth: "380px",
          lineHeight: "1.5",
          marginBottom: actionLabel ? "20px" : "0",
        }}
      >
        {description}
      </p>

      {actionLabel && onAction && (
        <button onClick={onAction} className="swiftslot-btn-primary">
          {actionLabel}
        </button>
      )}

      {/* Inline animation definition */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .empty-state {
          animation: fadeIn 0.25s ease;
        }
        @media (prefers-reduced-motion: reduce) {
          .empty-state { animation-duration: 0.001ms; }
        }
      `}</style>
    </div>
  );
}
