import React from "react";
import { Check, Clock, AlertTriangle, ArrowRight, CircleDot } from "lucide-react";

/**
 * TrackingTimeline component displays a vertical timeline of delivery milestones.
 * It now uses the design‑system CSS variables for colours and includes subtle
 * entry animations while respecting `prefers‑reduced‑motion`.
 */
export default function TrackingTimeline({ timeline = [] }) {
  if (!timeline || timeline.length === 0) {
    return (
      <div
        style={{
          padding: "20px",
          color: "var(--color-text-secondary)",
          textAlign: "center",
        }}
      >
        No milestone updates recorded yet.
      </div>
    );
  }

  return (
    <div style={{ position: "relative", paddingLeft: "36px" }}>
      {/* Continuous Connecting Line */}
      <div
        style={{
          position: "absolute",
          left: "17px",
          top: "16px",
          bottom: "24px",
          width: "2px",
          backgroundColor: "var(--color-border)",
          zIndex: 1,
        }}
      />

      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {timeline.map((item, idx) => {
          const isCompleted = item.status === "COMPLETED" || item.done === true;
          const isCurrent = item.status === "CURRENT" || item.current === true;
          const isFailed = item.status === "FAILED" || item.failed === true;

          // Default (future) badge styling
          let badgeBg = "var(--color-bg-card)";
          let badgeBorder = "var(--color-border)";
          let badgeColor = "var(--color-text-secondary)";
          let shadow = "none";

          if (isFailed) {
            badgeBg = "var(--color-error)";
            badgeBorder = "var(--color-error)";
            badgeColor = "var(--color-text-on-dark)";
            shadow = "0 0 0 4px rgba(var(--color-error-rgb), 0.2)";
          } else if (isCurrent) {
            badgeBg = "var(--color-electric-blue)";
            badgeBorder = "var(--color-electric-blue)";
            badgeColor = "var(--color-text-on-dark)";
            shadow = "0 0 0 4px rgba(var(--color-electric-blue-rgb), 0.2)";
          } else if (isCompleted) {
            badgeBg = "var(--color-success)";
            badgeBorder = "var(--color-success)";
            badgeColor = "var(--color-text-on-dark)";
          }

          return (
            <div
              key={idx}
              style={{ position: "relative" }}
              className="timeline-item"
            >
              {/* Node indicator */}
              <div
                style={{
                  position: "absolute",
                  left: "-36px",
                  top: "2px",
                  width: "30px",
                  height: "30px",
                  borderRadius: "50%",
                  backgroundColor: badgeBg,
                  border: `2px solid ${badgeBorder}`,
                  color: badgeColor,
                  display: "grid",
                  placeItems: "center",
                  boxShadow: shadow,
                  zIndex: 2,
                  transition: "all 0.2s ease",
                }}
              >
                {isFailed ? (
                  <AlertTriangle size={14} strokeWidth={2.5} />
                ) : isCompleted ? (
                  <Check size={16} strokeWidth={2.5} />
                ) : isCurrent ? (
                  <CircleDot size={16} strokeWidth={2.5} />
                ) : (
                  <Clock size={13} strokeWidth={2} />
                )}
              </div>

              {/* Text content */}
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "6px",
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      fontSize: "14px",
                      fontWeight: isCurrent ? 700 : 600,
                      color: isFailed
                        ? "var(--color-error)"
                        : isCurrent
                        ? "var(--color-electric-blue)"
                        : isCompleted
                        ? "var(--color-text-heading)"
                        : "var(--color-text-secondary)",
                    }}
                  >
                    {item.step || item.title}
                  </h4>
                  <span
                    style={{
                      fontSize: "12px",
                      color: isCurrent ? "var(--color-electric-blue)" : "var(--color-text-secondary)",
                      fontWeight: isCurrent ? 600 : 400,
                    }}
                  >
                    {item.time || item.timestamp}
                  </span>
                </div>

                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: "13px",
                    color: isCurrent ? "var(--color-text-main)" : "var(--color-text-secondary)",
                    lineHeight: "1.4",
                  }}
                >
                  {item.desc || item.description}
                </p>

                {isCurrent && (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      marginTop: "6px",
                      padding: "2px 8px",
                      backgroundColor: "var(--color-bg-subtle)",
                      color: "var(--color-electric-blue)",
                      borderRadius: "4px",
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.4px",
                      textTransform: "uppercase",
                    }}
                  >
                    <span>Current Stage</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
