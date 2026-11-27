import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

export default function StatCard({
  icon: Icon,
  title,
  value,
  trend,
  trendType = "positive",
  subtitle,
  variant = "blue"
}) {
  const variantStyles = {
    blue: { bg: "var(--color-electric-blue)", color: "var(--color-text-on-dark)" },
    green: { bg: "var(--color-success)", color: "var(--color-text-on-dark)" },
    amber: { bg: "var(--color-warning)", color: "var(--color-text-on-dark)" },
    red: { bg: "var(--color-error)", color: "var(--color-text-on-dark)" },
    navy: { bg: "var(--color-midnight-navy)", color: "var(--color-text-on-dark)" }
  };

  const style = variantStyles[variant] || variantStyles.blue;

  return (
    <div className="swiftslot-card" style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}>
      {Icon && (
        <div
          style={{
            width: "46px",
            height: "46px",
            borderRadius: "12px",
            display: "grid",
            placeItems: "center",
            backgroundColor: style.bg,
            color: style.color,
            flexShrink: 0
          }}
        >
          <Icon size={22} />
        </div>
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: "13px",
            fontWeight: "600",
            color: "var(--color-text-secondary)",
            margin: 0
          }}
        >
          {title}
        </p>

        <h3
          style={{
            fontSize: "26px",
            fontWeight: "800",
            color: "var(--color-text-main)",
            margin: "4px 0",
            letterSpacing: "-0.5px"
          }}
        >
          {value}
        </h3>

        {trend && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "12px",
              fontWeight: "600",
              color: trendType === "positive" ? "var(--color-success)" : "var(--color-error)",
              marginTop: "2px"
            }}
          >
            {trendType === "positive" ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
            <span>{trend}</span>
          </div>
        )}

        {subtitle && !trend && (
          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--color-text-secondary)" }}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
