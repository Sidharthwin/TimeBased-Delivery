import React from "react";
import { Loader2 } from "lucide-react";

/**
 * LoadingSpinner component shows a centered spinner with an optional message.
 * Styling now follows the design‑system variables and respects reduced‑motion.
 */
export default function LoadingSpinner({ message = "Loading..." }) {
  return (
    <div
      className="loading-spinner"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        gap: "12px",
        color: "var(--color-text-secondary)",
      }}
    >
      <Loader2
        size={32}
        style={{
          color: "var(--color-accent-primary)",
          animation: "spin 1s linear infinite",
        }}
      />
      <p style={{ fontSize: "14px", fontWeight: "500" }}>{message}</p>

      {/* Inline animation definition respecting reduced motion */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .loading-spinner {
          animation: none; /* container itself doesn\'t animate */
        }
        @media (prefers-reduced-motion: reduce) {
          .loading-spinner > svg {
            animation-duration: 0.001ms !important;
          }
        }
      `}</style>
    </div>
  );
}
