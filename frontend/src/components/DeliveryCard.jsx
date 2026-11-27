import React from "react";
import { Package, Clock, MapPin, ArrowRight, Calendar, User } from "lucide-react";
import StatusBadge from "./StatusBadge";

export default function DeliveryCard({
  delivery,
  onTrack,
  onReschedule,
  onViewDetails
}) {
  const getCategoryIcon = (cat) => {
    switch ((cat || "").toLowerCase()) {
      case "electronics":
        return "🎧";
      case "documents":
        return "📄";
      case "groceries":
      case "perishable food":
        return "🍎";
      case "personal care":
        return "🧴";
      default:
        return "📦";
    }
  };

  return (
    <article
      style={{
        backgroundColor: "var(--color-bg-card)",
        border: `1px solid var(--color-border)`,
        borderRadius: "16px",
        padding: "20px",
        boxShadow: "0 2px 8px rgba(23, 43, 77, 0.04)",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        transition: "all 0.2s ease"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--color-border)";
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(38, 116, 232, 0.08)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "#E6EDF8";
        e.currentTarget.style.boxShadow = "0 2px 8px rgba(23, 43, 77, 0.04)";
      }}
    >
      {/* Top row: Icon, Name, Tracking ID, Status */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              backgroundColor: "var(--color-bg-main)",
              display: "grid",
              placeItems: "center",
              fontSize: "22px",
              flexShrink: 0
            }}
          >
            {getCategoryIcon(delivery.category)}
          </div>

          <div style={{ minWidth: 0 }}>
            <h4
              style={{
                fontSize: "15px",
                fontWeight: "700",
                color: "var(--color-text-primary)",
                margin: 0,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {delivery.packageName}
            </h4>
            <span
              style={{
                fontSize: "12px",
                fontWeight: "600",
                color: "var(--color-accent-primary)",
                letterSpacing: "0.2px"
              }}
            >
              {delivery.id}
            </span>
          </div>
        </div>

        <StatusBadge status={delivery.status} />
      </div>

      {/* Middle info grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
          backgroundColor: "var(--color-bg-main)",
          padding: "12px 14px",
          borderRadius: "10px",
          border: "1px solid #F0F4FA",
          fontSize: "12px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-text-secondary)" }}>
          <Calendar size={14} color="var(--color-accent-primary)" />
          <span style={{ fontWeight: "600", color: "var(--color-text-primary)" }}>{delivery.date}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-text-secondary)" }}>
          <Clock size={14} color="var(--color-warning)" />
          <span style={{ fontWeight: "600", color: "var(--color-text-primary)" }}>{delivery.slot}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-text-secondary)", gridColumn: "1 / -1" }}>
          <MapPin size={14} color="var(--color-text-muted)" style={{ flexShrink: 0 }} />
          <span
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
          >
            {delivery.receiver?.address || "Saved Delivery Address"}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}>
          <span style={{ color: "var(--color-text-muted)", fontWeight: "600" }}>Progress</span>
          <span style={{ color: "var(--color-text-primary)", fontWeight: "700" }}>{delivery.progress || 20}%</span>
        </div>
        <div style={{ height: "6px", backgroundColor: "#EEF2F8", borderRadius: "9999px", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${delivery.progress || 20}%`,
              backgroundColor:
                delivery.status === "failed"
                  ? "var(--color-error)"
                  : delivery.status === "delivered"
                  ? "var(--color-success)"
                  : "var(--color-accent-primary)",
              borderRadius: "9999px",
              transition: "width 0.3s ease"
            }}
          />
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "2px" }}>
        <button
          type="button"
          onClick={() => onTrack && onTrack(delivery.id)}
          className="btn-primary"
          style={{
            flex: 1,
            padding: "8px 12px",
            fontSize: "12px",
            height: "36px"
          }}
        >
          Track Parcel <ArrowRight size={13} />
        </button>

        {delivery.status !== "delivered" && delivery.status !== "failed" && onReschedule && (
          <button
            type="button"
            onClick={() => onReschedule(delivery)}
            className="btn-secondary"
            style={{
              padding: "8px 12px",
              fontSize: "12px",
              height: "36px"
            }}
          >
            Reschedule
          </button>
        )}

        {onViewDetails && (
          <button
            type="button"
            onClick={() => onViewDetails(delivery)}
            style={{
              padding: "8px 12px",
              fontSize: "12px",
              height: "36px",
              color: "var(--color-text-secondary)",
              fontWeight: "600",
              borderRadius: "8px",
              border: `1px solid var(--color-border)`
            }}
          >
            Details
          </button>
        )}
      </div>
    </article>
  );
}
