import React from "react";
import { CheckCircle2, Clock, Truck, Package, AlertCircle, XCircle, ShieldCheck } from "lucide-react";

export default function StatusBadge({ status, size = "md" }) {
  const norm = (status || "").toUpperCase().replace(/[\s-]/g, "_");

  const configs = {
    ORDER_PLACED: {
      label: "Order Booked",
      bg: "var(--color-bg-card-secondary)",
      color: "var(--color-accent-primary)",
      border: "#C8DDFF",
      icon: Clock
    },
    BOOKING_CONFIRMED: {
      label: "Booking Confirmed",
      bg: "var(--color-bg-card-secondary)",
      color: "var(--color-accent-primary)",
      border: "#C8DDFF",
      icon: Clock
    },
    ACCEPTED: {
      label: "Courier Assigned",
      bg: "#EEF2FF",
      color: "#4F46E5",
      border: "#C7D2FE",
      icon: Package
    },
    ASSIGNED: {
      label: "Courier Assigned",
      bg: "#EEF2FF",
      color: "#4F46E5",
      border: "#C7D2FE",
      icon: Package
    },
    PICKED_UP: {
      label: "Picked Up",
      bg: "#F5F3FF",
      color: "#7C3AED",
      border: "#DDD6FE",
      icon: Package
    },
    IN_TRANSIT: {
      label: "In Transit",
      bg: "var(--color-bg-card-secondary)",
      color: "var(--color-accent-primary)",
      border: "#FCD8AB",
      icon: Truck
    },
    OUT_FOR_DELIVERY: {
      label: "Out for Delivery",
      bg: "var(--color-bg-card-secondary)",
      color: "#1D4ED8",
      border: "var(--color-border)",
      icon: Truck
    },
    DELIVERED: {
      label: "Delivered",
      bg: "var(--color-bg-card-secondary)",
      color: "var(--color-accent-primary)",
      border: "#A6E8C8",
      icon: CheckCircle2
    },
    ISSUE: {
      label: "Delivery Issue",
      bg: "#FDEEEE",
      color: "#D9534F",
      border: "#F8BDBD",
      icon: AlertCircle
    },
    FAILED: {
      label: "Delivery Issue",
      bg: "#FDEEEE",
      color: "#D9534F",
      border: "#F8BDBD",
      icon: AlertCircle
    },
    ACTIVE: {
      label: "Active Slot",
      bg: "var(--color-bg-card-secondary)",
      color: "var(--color-accent-primary)",
      border: "#A6E8C8",
      icon: ShieldCheck
    },
    FULL: {
      label: "Capacity Full",
      bg: "var(--color-bg-card-secondary)",
      color: "var(--color-accent-primary)",
      border: "#FCD8AB",
      icon: Clock
    },
    DISABLED: {
      label: "Disabled",
      bg: "#F1F4F9",
      color: "var(--color-text-muted)",
      border: "var(--color-border)",
      icon: XCircle
    }
  };

  const current = configs[norm] || {
    label: status || "Processing",
    bg: "#F1F4F9",
    color: "var(--color-text-muted)",
    border: "var(--color-border)",
    icon: Clock
  };

  const Icon = current.icon;
  const isSm = size === "sm";

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: isSm ? "4px" : "6px",
        padding: isSm ? "2px 8px" : "4px 10px",
        backgroundColor: current.bg,
        color: current.color,
        border: `1px solid ${current.border}`,
        borderRadius: "9999px",
        fontSize: isSm ? "11px" : "12px",
        fontWeight: "600",
        lineHeight: 1.2,
        whiteSpace: "nowrap"
      }}
    >
      <Icon size={isSm ? 11 : 13} />
      <span>{current.label}</span>
    </span>
  );
}
