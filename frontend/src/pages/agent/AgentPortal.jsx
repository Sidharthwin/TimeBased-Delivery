import React, { useState, useEffect } from "react";
import AppLayout from "../../layouts/AppLayout";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { deliveryService } from "../../services/delivery.service";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import TrackingTimeline from "../../components/TrackingTimeline";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import {
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Truck,
  Phone,
  MapPin,
  CalendarDays,
  User,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  Navigation,
  HelpCircle,
  ArrowRight,
  Check,
  XCircle,
  Sliders
} from "lucide-react";

export default function AgentPortal({ initialTab = "my_day" }) {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onDuty, setOnDuty] = useState(true);

  // Status Action Modals
  const [deliveredModalOpen, setDeliveredModalOpen] = useState(false);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);

  const [deliveredNote, setDeliveredNote] = useState("Handed over to recipient in person. Verified with customer OTP.");
  const [issueReason, setIssueReason] = useState("Customer unavailable at premises");
  const [issueNotes, setIssueNotes] = useState("");

  const [detailModalDelivery, setDetailModalDelivery] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const list = await deliveryService.getAgentDeliveries(user?.id);
      setDeliveries(list);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load assigned deliveries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  // Deliveries segmentation
  const pendingDeliveries = deliveries.filter((d) => d.status !== "DELIVERED" && d.status !== "ISSUE");
  const completedDeliveries = deliveries.filter((d) => d.status === "DELIVERED");
  const nextPriorityDelivery = deliveries.find((d) => ["OUT_FOR_DELIVERY", "IN_TRANSIT", "PICKED_UP", "ACCEPTED"].includes(d.status));

  // Step Transitions
  const handleTransition = async (delivery, targetStatus, payload = {}) => {
    try {
      await deliveryService.updateDeliveryStatus(delivery.id, targetStatus, payload);
      toast.success(`Updated ${delivery.trackingId} to ${targetStatus.replace(/_/g, " ")}`);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Status update failed");
    }
  };

  // Open Handover Dialog
  const openDeliveredModal = (del) => {
    setSelectedDelivery(del);
    setDeliveredNote(`Handed over to ${del.receiver?.name || "recipient"}. Verified with OTP 4891.`);
    setDeliveredModalOpen(true);
  };

  const handleConfirmDelivered = async (e) => {
    e.preventDefault();
    if (!selectedDelivery) return;
    await handleTransition(selectedDelivery, "DELIVERED", { note: deliveredNote });
    setDeliveredModalOpen(false);
    setSelectedDelivery(null);
  };

  // Open Issue Dialog
  const openIssueModal = (del) => {
    setSelectedDelivery(del);
    setIssueReason("Customer unavailable at premises");
    setIssueNotes("");
    setIssueModalOpen(true);
  };

  const handleConfirmIssue = async (e) => {
    e.preventDefault();
    if (!selectedDelivery) return;
    const fullNote = `${issueReason}${issueNotes ? `: ${issueNotes}` : ""}`;
    await handleTransition(selectedDelivery, "ISSUE", { failureReason: fullNote });
    setIssueModalOpen(false);
    setSelectedDelivery(null);
  };

  return (
    <AppLayout
      title={
        activeTab === "my_day"
          ? "My Day — Delivery Workspace"
          : activeTab === "assigned"
          ? "Assigned Deliveries"
          : activeTab === "schedule"
          ? "Today's Time-Slot Schedule"
          : activeTab === "history"
          ? "Delivery History"
          : activeTab === "profile"
          ? "Agent Profile"
          : "Driver Help & Safety"
      }
      subtitle={`Logged in as ${user?.name || "Delivery Agent"} · On-Duty Courier Run`}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {/* ==================== TAB 1: MY DAY ==================== */}
      {activeTab === "my_day" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Duty status toggle bar */}
          <div
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "16px",
              border: "1px solid var(--color-border)",
              padding: "16px 20px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              boxShadow: "0 2px 6px rgba(20, 36, 58, 0.04)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  backgroundColor: onDuty ? "#169B62" : "var(--color-text-muted)",
                  boxShadow: onDuty ? "0 0 0 4px rgba(22, 155, 98, 0.2)" : "none"
                }}
              />
              <div>
                <strong style={{ fontSize: "14px", color: "var(--color-bg-sidebar)" }}>
                  Shift Status: {onDuty ? "Active On-Duty" : "Off-Duty / On Break"}
                </strong>
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                  Zone: {user?.zone || "East Bangalore Hub (Bellandur / Indiranagar)"}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setOnDuty(!onDuty);
                toast.info(`Shift status changed to: ${!onDuty ? "On-Duty" : "Off-Duty"}`);
              }}
              className="swiftslot-btn-secondary"
              style={{ padding: "8px 16px", fontSize: "13px" }}
            >
              <Sliders size={14} /> Toggle Shift ({onDuty ? "Go Off Duty" : "Resume Shift"})
            </button>
          </div>

          {/* Today's KPI Metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            <StatCard
              icon={Package}
              title="Today's Assigned"
              value={deliveries.length}
              subtitle="Parcels in daily run"
              variant="blue"
            />
            <StatCard
              icon={Clock}
              title="Pending In Queue"
              value={pendingDeliveries.length}
              subtitle="Awaiting drop-off"
              variant={pendingDeliveries.length > 0 ? "amber" : "green"}
            />
            <StatCard
              icon={CheckCircle2}
              title="Completed Drops"
              value={completedDeliveries.length}
              subtitle="Verified deliveries"
              variant="green"
            />
            <StatCard
              icon={ShieldCheck}
              title="On-Time SLA"
              value="100%"
              subtitle="Guaranteed window compliance"
              variant="blue"
            />
          </div>

          {/* Next Assigned Stop Priority Spotlight */}
          {nextPriorityDelivery ? (
            <div
              style={{
                backgroundColor: "var(--color-bg-sidebar)",
                borderRadius: "18px",
                padding: "24px",
                color: "var(--color-text-on-dark)",
                boxShadow: "0 10px 25px rgba(20, 36, 58, 0.15)",
                backgroundImage: "radial-gradient(circle at top right, rgba(40, 111, 232, 0.3) 0%, transparent 60%)"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#60A5FA", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Next Priority Stop
                  </span>
                  <StatusBadge status={nextPriorityDelivery.status} />
                </div>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "#E69A36", backgroundColor: "rgba(230, 154, 54, 0.15)", padding: "4px 10px", borderRadius: "8px" }}>
                  Slot: {nextPriorityDelivery.slotTime}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "18px", marginBottom: "20px" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)", textTransform: "uppercase" }}>RECIPIENT</div>
                  <div style={{ fontSize: "17px", fontWeight: "800", color: "var(--color-text-on-dark)" }}>{nextPriorityDelivery.receiver?.name}</div>
                  <a
                    href={`tel:${nextPriorityDelivery.receiver?.phone}`}
                    style={{ fontSize: "13px", color: "#60A5FA", display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "2px" }}
                  >
                    <Phone size={13} /> {nextPriorityDelivery.receiver?.phone} (Click to Call)
                  </a>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)", textTransform: "uppercase" }}>DELIVERY ADDRESS</div>
                  <div style={{ fontSize: "14px", color: "#E2E8F0", marginTop: "2px", lineHeight: "1.4" }}>
                    {nextPriorityDelivery.receiver?.street}, {nextPriorityDelivery.receiver?.pinCode}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)", textTransform: "uppercase" }}>PACKAGE</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--color-text-on-dark)" }}>
                    {nextPriorityDelivery.packageDetails?.description}
                  </div>
                  <div style={{ fontSize: "12px", color: "#9AA6BA" }}>
                    {nextPriorityDelivery.packageDetails?.weight} · {nextPriorityDelivery.packageDetails?.category}
                  </div>
                </div>
              </div>

              {/* Action Buttons for Next Stop */}
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", borderTop: "1px solid rgba(255, 255, 255, 0.12)", paddingTop: "16px" }}>
                {nextPriorityDelivery.status === "ORDER_PLACED" && (
                  <button
                    onClick={() => handleTransition(nextPriorityDelivery, "ACCEPTED")}
                    className="swiftslot-btn-primary"
                    style={{ padding: "10px 20px" }}
                  >
                    Accept Delivery
                  </button>
                )}

                {nextPriorityDelivery.status === "ACCEPTED" && (
                  <button
                    onClick={() => handleTransition(nextPriorityDelivery, "PICKED_UP")}
                    className="swiftslot-btn-primary"
                    style={{ padding: "10px 20px" }}
                  >
                    <Package size={16} /> Mark Picked Up
                  </button>
                )}

                {nextPriorityDelivery.status === "PICKED_UP" && (
                  <button
                    onClick={() => handleTransition(nextPriorityDelivery, "IN_TRANSIT")}
                    className="swiftslot-btn-primary"
                    style={{ padding: "10px 20px" }}
                  >
                    <Truck size={16} /> Mark In Transit
                  </button>
                )}

                {nextPriorityDelivery.status === "IN_TRANSIT" && (
                  <button
                    onClick={() => handleTransition(nextPriorityDelivery, "OUT_FOR_DELIVERY")}
                    className="swiftslot-btn-primary"
                    style={{ backgroundColor: "#E69A36", padding: "10px 20px" }}
                  >
                    <Navigation size={16} /> Mark Out for Delivery
                  </button>
                )}

                {nextPriorityDelivery.status === "OUT_FOR_DELIVERY" && (
                  <>
                    <button
                      onClick={() => openDeliveredModal(nextPriorityDelivery)}
                      className="swiftslot-btn-primary"
                      style={{ backgroundColor: "#169B62", padding: "10px 22px" }}
                    >
                      <CheckCircle2 size={16} /> Mark Delivered
                    </button>
                    <button
                      onClick={() => openIssueModal(nextPriorityDelivery)}
                      style={{
                        padding: "10px 18px",
                        borderRadius: "12px",
                        backgroundColor: "rgba(217, 83, 79, 0.2)",
                        color: "#F87171",
                        border: "1px solid rgba(217, 83, 79, 0.35)",
                        fontSize: "14px",
                        fontWeight: "600",
                        cursor: "pointer"
                      }}
                    >
                      <AlertCircle size={15} /> Report Issue
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div style={{ backgroundColor: "var(--color-text-on-dark)", borderRadius: "16px", border: "1px solid var(--color-border)", padding: "32px", textAlign: "center" }}>
              <CheckCircle2 size={40} color="#169B62" style={{ margin: "0 auto 10px" }} />
              <h3 style={{ margin: "0 0 6px", fontSize: "18px", color: "var(--color-bg-sidebar)" }}>All Deliveries Completed!</h3>
              <p style={{ margin: 0, fontSize: "14px", color: "var(--color-text-muted)" }}>You have no pending deliveries in your queue for today.</p>
            </div>
          )}

          {/* Quick Active Queue */}
          <div className="swiftslot-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                Active Queue ({pendingDeliveries.length})
              </h3>
              <button
                onClick={() => setActiveTab("assigned")}
                style={{ fontSize: "13px", fontWeight: "600", color: "var(--color-accent-primary)", cursor: "pointer" }}
              >
                View Full List
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {pendingDeliveries.map((del) => (
                <div
                  key={del.id}
                  style={{
                    padding: "12px 16px",
                    borderRadius: "10px",
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-bg-main)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontWeight: "800", fontFamily: "monospace", color: "var(--color-accent-primary)" }}>{del.trackingId}</span>
                    <StatusBadge status={del.status} size="sm" />
                    <span style={{ fontSize: "13px", color: "var(--color-bg-sidebar)", fontWeight: "600" }}>{del.receiver?.name}</span>
                  </div>

                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#E69A36" }}>
                    Slot: {del.slotTime}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: ASSIGNED DELIVERIES ==================== */}
      {activeTab === "assigned" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Assigned Deliveries ({deliveries.length})
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
              Manage parcel drop-offs with single-tap status actions optimized for mobile.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {deliveries.map((del) => (
              <div
                key={del.id}
                style={{
                  backgroundColor: "var(--color-text-on-dark)",
                  borderRadius: "16px",
                  border: "1px solid var(--color-border)",
                  padding: "20px",
                  boxShadow: "0 2px 8px rgba(20, 36, 58, 0.04)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "16px", fontWeight: "800", color: "var(--color-accent-primary)", fontFamily: "monospace" }}>
                      {del.trackingId}
                    </span>
                    <StatusBadge status={del.status} />
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#E69A36", backgroundColor: "#FEF4E8", padding: "3px 8px", borderRadius: "6px" }}>
                      <Clock size={12} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                      {del.slotTime}
                    </span>
                  </div>

                  <button
                    onClick={() => setDetailModalDelivery(del)}
                    style={{ fontSize: "12px", color: "var(--color-accent-primary)", fontWeight: "600", cursor: "pointer" }}
                  >
                    View Timeline
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", backgroundColor: "var(--color-bg-main)", padding: "14px 18px", borderRadius: "10px", fontSize: "13px" }}>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>CUSTOMER / RECIPIENT</div>
                    <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{del.receiver?.name}</div>
                    <a href={`tel:${del.receiver?.phone}`} style={{ color: "var(--color-accent-primary)", display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                      <Phone size={13} /> {del.receiver?.phone}
                    </a>
                  </div>

                  <div>
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>DELIVERY ADDRESS</div>
                    <div style={{ color: "var(--color-bg-sidebar)", marginTop: "2px" }}>
                      {del.receiver?.street}, {del.receiver?.city} - {del.receiver?.pinCode}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>PACKAGE INFO</div>
                    <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{del.packageDetails?.description}</div>
                    <div style={{ color: "var(--color-text-muted)" }}>{del.packageDetails?.weight} · {del.packageDetails?.category}</div>
                  </div>
                </div>

                {/* Valid Actions for Current Status */}
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                  {del.status === "ORDER_PLACED" && (
                    <button
                      onClick={() => handleTransition(del, "ACCEPTED")}
                      className="swiftslot-btn-primary"
                    >
                      Accept Delivery
                    </button>
                  )}

                  {del.status === "ACCEPTED" && (
                    <button
                      onClick={() => handleTransition(del, "PICKED_UP")}
                      className="swiftslot-btn-primary"
                    >
                      <Package size={15} /> Mark Picked Up
                    </button>
                  )}

                  {del.status === "PICKED_UP" && (
                    <button
                      onClick={() => handleTransition(del, "IN_TRANSIT")}
                      className="swiftslot-btn-primary"
                    >
                      <Truck size={15} /> Mark In Transit
                    </button>
                  )}

                  {del.status === "IN_TRANSIT" && (
                    <button
                      onClick={() => handleTransition(del, "OUT_FOR_DELIVERY")}
                      className="swiftslot-btn-primary"
                      style={{ backgroundColor: "#E69A36" }}
                    >
                      <Navigation size={15} /> Mark Out for Delivery
                    </button>
                  )}

                  {del.status === "OUT_FOR_DELIVERY" && (
                    <>
                      <button
                        onClick={() => openDeliveredModal(del)}
                        className="swiftslot-btn-primary"
                        style={{ backgroundColor: "#169B62" }}
                      >
                        <CheckCircle2 size={16} /> Mark Delivered
                      </button>
                      <button
                        onClick={() => openIssueModal(del)}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "10px",
                          backgroundColor: "#FDEEEE",
                          color: "#D9534F",
                          border: "1px solid #F8BDBD",
                          fontWeight: "600",
                          fontSize: "13px",
                          cursor: "pointer"
                        }}
                      >
                        Report Issue
                      </button>
                    </>
                  )}

                  {del.status === "DELIVERED" && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#169B62", fontSize: "13px", fontWeight: "700" }}>
                      <CheckCircle2 size={16} /> Completed: {del.deliveryProof || "Handed over safely"}
                    </div>
                  )}

                  {del.status === "ISSUE" && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#D9534F", fontSize: "13px", fontWeight: "600" }}>
                      <AlertCircle size={16} /> Exception: {del.failureReason}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: SCHEDULE ==================== */}
      {activeTab === "schedule" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "800px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Today's Route Schedule
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
              Deliveries organized strictly by 2-hour window sequence
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {[
              { window: "08:00 AM – 10:00 AM", period: "Morning Run" },
              { window: "10:00 AM – 12:00 PM", period: "Midday Run" },
              { window: "12:00 PM – 02:00 PM", period: "Afternoon Run 1" },
              { window: "02:00 PM – 04:00 PM", period: "Afternoon Run 2" },
              { window: "04:00 PM – 06:00 PM", period: "Evening Run" },
              { window: "06:00 PM – 08:00 PM", period: "Night Run" }
            ].map((slotInfo) => {
              const slotDeliveries = deliveries.filter((d) => d.slotTime === slotInfo.window);
              return (
                <div
                  key={slotInfo.window}
                  style={{
                    backgroundColor: "var(--color-text-on-dark)",
                    borderRadius: "14px",
                    border: "1px solid var(--color-border)",
                    padding: "18px",
                    boxShadow: "0 2px 6px rgba(20, 36, 58, 0.03)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", borderBottom: "1px solid #F1F4F9", paddingBottom: "10px" }}>
                    <div>
                      <span style={{ fontSize: "15px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>{slotInfo.window}</span>
                      <span style={{ marginLeft: "8px", fontSize: "12px", color: "var(--color-text-muted)" }}>({slotInfo.period})</span>
                    </div>
                    <span style={{ fontSize: "12px", fontWeight: "700", color: slotDeliveries.length > 0 ? "var(--color-accent-primary)" : "var(--color-text-muted)" }}>
                      {slotDeliveries.length} package{slotDeliveries.length !== 1 ? "s" : ""}
                    </span>
                  </div>

                  {slotDeliveries.length === 0 ? (
                    <div style={{ fontSize: "13px", color: "#9AA6BA", fontStyle: "italic" }}>
                      No packages scheduled for this slot window.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {slotDeliveries.map((del) => (
                        <div
                          key={del.id}
                          style={{
                            padding: "10px 14px",
                            backgroundColor: "var(--color-bg-main)",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            fontSize: "13px"
                          }}
                        >
                          <div>
                            <strong style={{ color: "var(--color-accent-primary)", fontFamily: "monospace" }}>{del.trackingId}</strong> — {del.receiver?.name} ({del.receiver?.street})
                          </div>
                          <StatusBadge status={del.status} size="sm" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: HISTORY ==================== */}
      {activeTab === "history" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
            Completed Delivery History ({completedDeliveries.length})
          </h3>

          {completedDeliveries.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No completed deliveries today"
              description="Deliveries you complete with recipient verification will show up here."
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {completedDeliveries.map((del) => (
                <div
                  key={del.id}
                  style={{
                    backgroundColor: "var(--color-text-on-dark)",
                    borderRadius: "14px",
                    border: "1px solid var(--color-border)",
                    padding: "16px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px"
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ fontWeight: "800", fontFamily: "monospace", color: "var(--color-bg-sidebar)" }}>{del.trackingId}</span>
                      <StatusBadge status="DELIVERED" size="sm" />
                    </div>
                    <div style={{ fontSize: "13px", color: "var(--color-text-muted)", marginTop: "4px" }}>
                      Delivered to {del.receiver?.name} ({del.receiver?.city}) · {del.deliveryProof}
                    </div>
                  </div>

                  <button
                    onClick={() => setDetailModalDelivery(del)}
                    className="swiftslot-btn-secondary"
                    style={{ padding: "6px 14px", fontSize: "12px" }}
                  >
                    View Timeline
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: PROFILE ==================== */}
      {activeTab === "profile" && (
        <div style={{ maxWidth: "600px", backgroundColor: "var(--color-text-on-dark)", borderRadius: "16px", border: "1px solid var(--color-border)", padding: "28px" }}>
          <h3 style={{ margin: "0 0 20px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
            Courier Agent Profile
          </h3>

          <div style={{ display: "flex", alignItems: "center", gap: "16px", paddingBottom: "20px", borderBottom: "1px solid var(--color-border)", marginBottom: "20px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                backgroundColor: "var(--color-accent-primary)",
                color: "var(--color-text-on-dark)",
                display: "grid",
                placeItems: "center",
                fontSize: "20px",
                fontWeight: "700"
              }}
            >
              {user?.avatar || "RK"}
            </div>
            <div>
              <div style={{ fontSize: "17px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>{user?.name}</div>
              <div style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>{user?.email}</div>
              <div style={{ marginTop: "4px", fontSize: "12px", fontWeight: "700", color: "#169B62", backgroundColor: "#E8F8F0", padding: "2px 8px", borderRadius: "4px", display: "inline-block" }}>
                Rating: 4.9 ★ · Certified Courier
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Assigned Vehicle:</span>
              <strong style={{ color: "var(--color-bg-sidebar)" }}>{user?.vehicle || "Hero Electric Cargo Bike"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Delivery Hub Zone:</span>
              <strong style={{ color: "var(--color-bg-sidebar)" }}>{user?.zone || "East Bangalore Hub"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Contact Number:</span>
              <strong style={{ color: "var(--color-bg-sidebar)" }}>{user?.phone}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--color-text-muted)" }}>Completed Deliveries (Today):</span>
              <strong style={{ color: "#169B62" }}>{completedDeliveries.length} Packages</strong>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 6: HELP & SAFETY ==================== */}
      {activeTab === "help" && (
        <div style={{ maxWidth: "680px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="swiftslot-card">
            <h3 style={{ margin: "0 0 10px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Field Dispatcher & Driver Helpline
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--color-text-muted)" }}>
              Need immediate assistance on route? Call our central logistics dispatch.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px" }}>
              <div style={{ padding: "14px", backgroundColor: "var(--color-bg-main)", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong style={{ color: "var(--color-bg-sidebar)" }}>Depot Dispatcher Hotline</strong>
                  <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Route re-assignments and customer contact issues</div>
                </div>
                <a href="tel:+918044556677" className="swiftslot-btn-primary" style={{ padding: "6px 14px", fontSize: "12px" }}>
                  Call Dispatch
                </a>
              </div>

              <div style={{ padding: "14px", backgroundColor: "var(--color-bg-main)", borderRadius: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong style={{ color: "var(--color-bg-sidebar)" }}>Roadside EV Bike Support</strong>
                  <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Battery swap & vehicle breakdown support</div>
                </div>
                <a href="tel:+918044558899" className="swiftslot-btn-secondary" style={{ padding: "6px 14px", fontSize: "12px" }}>
                  Call Tech
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELIVERED MODAL */}
      <Modal
        isOpen={deliveredModalOpen}
        onClose={() => setDeliveredModalOpen(false)}
        title="Confirm Delivery Handover"
      >
        {selectedDelivery && (
          <form onSubmit={handleConfirmDelivered} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ backgroundColor: "var(--color-bg-main)", padding: "14px", borderRadius: "10px", fontSize: "13px" }}>
              <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>Shipment: {selectedDelivery.trackingId}</div>
              <div style={{ color: "var(--color-text-muted)", marginTop: "2px" }}>
                Recipient: {selectedDelivery.receiver?.name} — {selectedDelivery.receiver?.street}
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                Handover Notes / Verification Details
              </label>
              <input
                type="text"
                required
                value={deliveredNote}
                onChange={(e) => setDeliveredNote(e.target.value)}
                style={{ width: "100%", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                onClick={() => setDeliveredModalOpen(false)}
                className="swiftslot-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="swiftslot-btn-primary"
                style={{ backgroundColor: "#169B62" }}
              >
                <CheckCircle2 size={16} /> Confirm Handover
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* REPORT ISSUE MODAL */}
      <Modal
        isOpen={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
        title="Report Delivery Issue"
      >
        {selectedDelivery && (
          <form onSubmit={handleConfirmIssue} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ backgroundColor: "#FDEEEE", border: "1px solid #F8BDBD", padding: "12px", borderRadius: "10px", fontSize: "13px", color: "#D9534F" }}>
              Reporting an issue will pause delivery and notify customer support for rescheduling.
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                Primary Reason *
              </label>
              <select
                value={issueReason}
                onChange={(e) => setIssueReason(e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px", backgroundColor: "var(--color-text-on-dark)" }}
              >
                <option value="Customer unavailable at premises">Customer unavailable at premises</option>
                <option value="Incorrect address or door locked">Incorrect address or door locked</option>
                <option value="Customer requested reschedule">Customer requested reschedule</option>
                <option value="Package damaged in transit">Package damaged in transit</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                Additional Driver Notes
              </label>
              <textarea
                rows={3}
                placeholder="Details of call attempt or gate security note..."
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "13px" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                onClick={() => setIssueModalOpen(false)}
                className="swiftslot-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="swiftslot-btn-primary"
                style={{ backgroundColor: "#D9534F" }}
              >
                Submit Issue Report
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* DETAIL MODAL */}
      <Modal
        isOpen={Boolean(detailModalDelivery)}
        onClose={() => setDetailModalDelivery(null)}
        title={`Shipment Progress: ${detailModalDelivery?.trackingId || ""}`}
      >
        {detailModalDelivery && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)", paddingBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>STATUS</div>
                <StatusBadge status={detailModalDelivery.status} />
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>TIME SLOT</div>
                <div style={{ fontWeight: "700", color: "#E69A36" }}>{detailModalDelivery.slotTime}</div>
              </div>
            </div>

            <TrackingTimeline timeline={detailModalDelivery.timeline} />
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
