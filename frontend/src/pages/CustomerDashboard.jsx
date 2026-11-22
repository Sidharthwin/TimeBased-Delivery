import React, { useState, useEffect } from "react";
import {
  Package,
  Clock,
  CalendarDays,
  Truck,
  CheckCircle2,
  TrendingUp,
  MapPin,
  Plus,
  ArrowRight,
  Headphones,
  Search,
  Check,
  Timer,
  AlertCircle,
  ExternalLink,
  Trash2,
  Star,
  Settings as SettingsIcon,
  ShieldCheck
} from "lucide-react";
import CustomerLayout from "../layouts/CustomerLayout";
import StatusBadge from "../components/StatusBadge";
import DeliveryCard from "../components/DeliveryCard";
import StatCard from "../components/StatCard";
import Modal from "../components/Modal";
import EmptyState from "../components/EmptyState";
import { deliveryApi, slotsApi } from "../services/api";

export default function CustomerDashboard({
  currentUser,
  onNavigate = () => {},
  onLogout = () => {}
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [deliveries, setDeliveries] = useState([]);
  const [slots, setSlots] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal states
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("Tomorrow");
  const [selectedRescheduleSlot, setSelectedRescheduleSlot] = useState(null);
  const [newAddressModalOpen, setNewAddressModalOpen] = useState(false);
  const [addresses, setAddresses] = useState(currentUser?.addresses || []);
  const [newAddr, setNewAddr] = useState({
    label: "Apartment",
    name: currentUser?.name || "Parijat Chakraborty",
    phone: currentUser?.phone || "+91 98765 43210",
    street: "",
    city: "Bangalore",
    state: "Karnataka",
    pinCode: "560103"
  });

  // Settings State
  const [preferences, setPreferences] = useState({
    emailAlerts: true,
    smsAlerts: true,
    whatsappAlerts: true,
    leaveWithNeighbor: false
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const allDeliveries = await deliveryApi.getAll();
    setDeliveries(allDeliveries);
    const allSlots = await slotsApi.getAll();
    setSlots(allSlots);
  };

  // Active delivery (first non-delivered)
  const activeDelivery = deliveries.find(
    (d) => d.status !== "delivered" && d.status !== "failed"
  ) || deliveries[0];

  // Upcoming delivery
  const upcomingDelivery = deliveries.find((d) => d.status === "order_confirmed") || deliveries[1];

  // Filtered deliveries for "My Deliveries" tab
  const filteredDeliveries = deliveries.filter((d) => {
    const matchesSearch =
      d.packageName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.receiver.name.toLowerCase().includes(searchQuery.toLowerCase());

    if (statusFilter === "all") return matchesSearch;
    if (statusFilter === "active")
      return matchesSearch && d.status !== "delivered" && d.status !== "failed";
    if (statusFilter === "delivered")
      return matchesSearch && d.status === "delivered";
    if (statusFilter === "failed")
      return matchesSearch && d.status === "failed";
    return matchesSearch;
  });

  // Reschedule handler
  const handleConfirmReschedule = async () => {
    if (!selectedDelivery || !selectedRescheduleSlot) return;
    await deliveryApi.reschedule(
      selectedDelivery.id,
      rescheduleDate === "Today" ? "14 Nov 2026" : "15 Nov 2026",
      selectedRescheduleSlot.timeWindow
    );
    setRescheduleModalOpen(false);
    await loadData();
    alert(`Delivery ${selectedDelivery.id} rescheduled to ${selectedRescheduleSlot.timeWindow} successfully!`);
  };

  // Add Address Handler
  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newAddr.street.trim() || !newAddr.pinCode.trim()) return;
    const newEntry = {
      id: `ADDR-${Date.now()}`,
      ...newAddr,
      isDefault: addresses.length === 0
    };
    setAddresses([...addresses, newEntry]);
    setNewAddressModalOpen(false);
    setNewAddr({
      label: "Other",
      name: currentUser?.name || "Parijat Chakraborty",
      phone: currentUser?.phone || "+91 98765 43210",
      street: "",
      city: "Bangalore",
      state: "Karnataka",
      pinCode: "560103"
    });
  };

  const handleSetDefaultAddress = (id) => {
    setAddresses(
      addresses.map((a) => ({
        ...a,
        isDefault: a.id === id
      }))
    );
  };

  const handleDeleteAddress = (id) => {
    setAddresses(addresses.filter((a) => a.id !== id));
  };

  return (
    <CustomerLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onNavigate={onNavigate}
      onLogout={onLogout}
      currentUser={currentUser}
    >
      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {/* Welcome Banner */}
          <section
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "20px",
              padding: "32px",
              border: "1px solid var(--color-bg-card)",
              boxShadow: "0 4px 20px rgba(38, 116, 232, 0.05)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "24px",
              background: "linear-gradient(135deg, var(--color-text-on-dark) 60%, #F0F6FF 100%)"
            }}
          >
            <div>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: "9999px",
                  backgroundColor: "#EDF4FF",
                  color: "#2674E8",
                  fontSize: "11px",
                  fontWeight: "700",
                  letterSpacing: "0.5px",
                  marginBottom: "8px"
                }}
              >
                SWIFTSLOT CUSTOMER HUB
              </span>

              <h2
                style={{
                  fontSize: "28px",
                  fontWeight: "800",
                  color: "var(--color-text-primary)",
                  letterSpacing: "-0.5px",
                  margin: 0
                }}
              >
                Good afternoon, {currentUser?.name || "Parijat"}! 👋
              </h2>

              <p style={{ fontSize: "14px", color: "#5A6A85", margin: "6px 0 20px", maxWidth: "480px" }}>
                You have <strong>{deliveries.filter((d) => d.status !== "delivered").length} deliveries scheduled</strong>.
                Your next package arrives today within your confirmed time window.
              </p>

              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => onNavigate("booking")}
                  className="btn-primary"
                  style={{ padding: "10px 20px" }}
                >
                  <Plus size={16} /> Book New Delivery
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate("slots")}
                  className="btn-secondary"
                  style={{ padding: "10px 18px" }}
                >
                  <Clock size={16} /> Browse Time Slots
                </button>
              </div>
            </div>

            {/* Banner graphics */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                backgroundColor: "var(--color-text-on-dark)",
                padding: "16px 20px",
                borderRadius: "16px",
                border: "1px solid var(--color-bg-card)",
                boxShadow: "0 6px 18px rgba(23, 43, 77, 0.04)"
              }}
            >
              <div
                style={{
                  width: "50px",
                  height: "50px",
                  borderRadius: "14px",
                  backgroundColor: "#EDF4FF",
                  color: "#2674E8",
                  display: "grid",
                  placeItems: "center"
                }}
              >
                <Clock size={28} />
              </div>
              <div>
                <span style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: "700", textTransform: "uppercase" }}>
                  Active Slot Window
                </span>
                <div style={{ fontSize: "16px", fontWeight: "800", color: "var(--color-text-primary)" }}>
                  10:00 AM – 12:00 PM
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-success)", fontWeight: "600" }}>
                  Courier Rajesh is 1.8 km away
                </div>
              </div>
            </div>
          </section>

          {/* Statistics Grid */}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "20px"
            }}
          >
            <StatCard
              icon={Package}
              title="Total Deliveries"
              value={deliveries.length.toString()}
              trend="+12%"
              trendType="positive"
              subtitle="from last month"
              variant="blue"
            />
            <StatCard
              icon={Truck}
              title="Active Deliveries"
              value={deliveries.filter((d) => d.status !== "delivered" && d.status !== "failed").length.toString()}
              subtitle="In transit & scheduled"
              variant="orange"
            />
            <StatCard
              icon={CheckCircle2}
              title="Successfully Delivered"
              value={deliveries.filter((d) => d.status === "delivered").length.toString()}
              trend="100%"
              trendType="positive"
              subtitle="on chosen slots"
              variant="green"
            />
            <StatCard
              icon={CalendarDays}
              title="Upcoming Slots"
              value="02"
              subtitle="Confirmed for tomorrow"
              variant="purple"
            />
          </section>

          {/* Active Delivery + Upcoming Delivery Section */}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
              gap: "24px"
            }}
          >
            {/* Active Delivery Panel */}
            {activeDelivery && (
              <div
                style={{
                  backgroundColor: "var(--color-text-on-dark)",
                  borderRadius: "18px",
                  padding: "24px",
                  border: "1px solid var(--color-bg-card)",
                  boxShadow: "0 2px 10px rgba(23, 43, 77, 0.04)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "18px"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "10px",
                        backgroundColor: "#EDF4FF",
                        color: "#2674E8",
                        display: "grid",
                        placeItems: "center"
                      }}
                    >
                      <Truck size={20} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                        Active Delivery
                      </h3>
                      <p style={{ fontSize: "12px", color: "var(--color-text-muted)", margin: 0 }}>
                        Tracking ID: {activeDelivery.id}
                      </p>
                    </div>
                  </div>

                  <StatusBadge status={activeDelivery.status} />
                </div>

                {/* Parcel Summary Card */}
                <div
                  style={{
                    backgroundColor: "var(--color-bg-main)",
                    borderRadius: "12px",
                    padding: "16px",
                    border: "1px solid var(--color-bg-card)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
                    <span style={{ fontSize: "28px" }}>📦</span>
                    <div>
                      <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                        {activeDelivery.packageName}
                      </h4>
                      <p style={{ fontSize: "12px", color: "#5A6A85", margin: "2px 0 0" }}>
                        Slot: {activeDelivery.slot} ({activeDelivery.date})
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div style={{ marginBottom: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                      <span style={{ color: "var(--color-text-muted)" }}>Delivery Progress</span>
                      <strong style={{ color: "#2674E8" }}>{activeDelivery.progress}%</strong>
                    </div>
                    <div style={{ height: "6px", backgroundColor: "var(--color-bg-card)", borderRadius: "9999px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${activeDelivery.progress}%`,
                          backgroundColor: "#2674E8"
                        }}
                      />
                    </div>
                  </div>

                  {/* Agent badge */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px" }}>
                    <span style={{ color: "#5A6A85" }}>Assigned Courier:</span>
                    <strong style={{ color: "var(--color-text-primary)" }}>
                      {activeDelivery.agentName} ({activeDelivery.agentPhone})
                    </strong>
                  </div>
                </div>

                {/* Delivery Timeline Preview */}
                <div>
                  <h4 style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-text-primary)", marginBottom: "12px" }}>
                    Delivery Journey
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {activeDelivery.timeline.slice(0, 4).map((step, idx) => (
                      <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "13px" }}>
                        <div
                          style={{
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            backgroundColor: step.done ? "var(--color-success)" : step.current ? "#2674E8" : "#E2E8F0",
                            color: "var(--color-text-on-dark)",
                            display: "grid",
                            placeItems: "center",
                            fontSize: "10px",
                            flexShrink: 0,
                            marginTop: "2px"
                          }}
                        >
                          {step.done ? <Check size={12} strokeWidth={3} /> : idx + 1}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}>
                            <strong style={{ color: step.current ? "#2674E8" : "var(--color-text-primary)" }}>{step.title}</strong>
                            <span style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>{step.time}</span>
                          </div>
                          <p style={{ fontSize: "12px", color: "#5A6A85", margin: "2px 0 0" }}>{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => onNavigate("tracking", { trackingId: activeDelivery.id })}
                    className="btn-primary"
                    style={{ flex: 1, padding: "10px", fontSize: "13px" }}
                  >
                    Track Live Map <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDelivery(activeDelivery);
                      setRescheduleModalOpen(true);
                    }}
                    className="btn-secondary"
                    style={{ padding: "10px 14px", fontSize: "13px" }}
                  >
                    Reschedule
                  </button>
                </div>
              </div>
            )}

            {/* Right Column: Upcoming Delivery & Tip Banner */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              {upcomingDelivery && (
                <div
                  style={{
                    backgroundColor: "var(--color-text-on-dark)",
                    borderRadius: "18px",
                    padding: "24px",
                    border: "1px solid var(--color-bg-card)",
                    boxShadow: "0 2px 10px rgba(23, 43, 77, 0.04)"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                    <CalendarDays size={18} color="#2674E8" />
                    <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                      Upcoming Delivery
                    </h3>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "16px",
                      backgroundColor: "var(--color-bg-main)",
                      padding: "16px",
                      borderRadius: "12px",
                      border: "1px solid var(--color-bg-card)",
                      marginBottom: "16px"
                    }}
                  >
                    <div
                      style={{
                        backgroundColor: "#2674E8",
                        color: "var(--color-text-on-dark)",
                        borderRadius: "10px",
                        padding: "10px 14px",
                        textAlign: "center"
                      }}
                    >
                      <div style={{ fontSize: "10px", fontWeight: "800", textTransform: "uppercase" }}>NOV</div>
                      <div style={{ fontSize: "22px", fontWeight: "800", lineHeight: 1.1 }}>15</div>
                      <div style={{ fontSize: "9px", opacity: 0.9 }}>SUN</div>
                    </div>

                    <div>
                      <h4 style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                        {upcomingDelivery.packageName}
                      </h4>
                      <p style={{ fontSize: "12px", color: "#5A6A85", margin: "4px 0 2px" }}>
                        <Clock size={12} style={{ display: "inline", marginRight: "4px" }} />
                        {upcomingDelivery.slot}
                      </p>
                      <p style={{ fontSize: "12px", color: "var(--color-text-muted)", margin: 0 }}>
                        <MapPin size={12} style={{ display: "inline", marginRight: "4px" }} />
                        {upcomingDelivery.receiver.address}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDelivery(upcomingDelivery);
                      setRescheduleModalOpen(true);
                    }}
                    className="btn-secondary"
                    style={{ width: "100%", padding: "10px", fontSize: "13px" }}
                  >
                    Manage / Reschedule Delivery
                  </button>
                </div>
              )}

              {/* SwiftSlot Tip Box */}
              <div
                style={{
                  backgroundColor: "var(--color-text-primary)",
                  color: "var(--color-text-on-dark)",
                  borderRadius: "18px",
                  padding: "24px",
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                <div style={{ position: "relative", zIndex: 1 }}>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: "800",
                      letterSpacing: "0.8px",
                      color: "#3B82F6",
                      textTransform: "uppercase"
                    }}
                  >
                    SWIFTSLOT ADVICE
                  </span>
                  <h4 style={{ fontSize: "17px", fontWeight: "800", margin: "6px 0 8px" }}>
                    You're in complete control of your time.
                  </h4>
                  <p style={{ fontSize: "13px", color: "#CBD5E1", lineHeight: "1.5", margin: 0 }}>
                    Never adjust your schedule for a courier. Choose exact delivery windows that match your routine.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Deliveries Table */}
          <section
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "18px",
              padding: "24px",
              border: "1px solid var(--color-bg-card)",
              boxShadow: "0 2px 10px rgba(23, 43, 77, 0.04)"
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "20px"
              }}
            >
              <div>
                <h3 style={{ fontSize: "17px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                  Recent Deliveries
                </h3>
                <p style={{ fontSize: "13px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
                  Overview of your shipments and parcels
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("deliveries")}
                style={{
                  fontSize: "13px",
                  fontWeight: "700",
                  color: "#2674E8",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                View All Deliveries <ArrowRight size={14} />
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--color-bg-card)", textAlign: "left", color: "var(--color-text-muted)" }}>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase" }}>Package</th>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase" }}>Tracking ID</th>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase" }}>Date</th>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase" }}>Time Slot</th>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase" }}>Status</th>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase" }}>Fee</th>
                    <th style={{ padding: "12px 16px", fontWeight: "700", fontSize: "11px", textTransform: "uppercase", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.slice(0, 5).map((item) => (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid #F0F4FA",
                        transition: "background 0.15s ease"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "var(--color-bg-main)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <td style={{ padding: "14px 16px", fontWeight: "600", color: "var(--color-text-primary)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span>📦</span>
                          <span>{item.packageName}</span>
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: "700", color: "#2674E8" }}>
                        {item.id}
                      </td>
                      <td style={{ padding: "14px 16px", color: "#5A6A85" }}>{item.date}</td>
                      <td style={{ padding: "14px 16px", color: "#5A6A85" }}>{item.slot}</td>
                      <td style={{ padding: "14px 16px" }}>
                        <StatusBadge status={item.status} />
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: "600", color: "var(--color-text-primary)" }}>
                        ₹{item.amount}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => onNavigate("tracking", { trackingId: item.id })}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            backgroundColor: "#EDF4FF",
                            color: "#2674E8",
                            fontSize: "12px",
                            fontWeight: "700"
                          }}
                        >
                          Track
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recommended Time Slots Grid */}
          <section
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "18px",
              padding: "24px",
              border: "1px solid var(--color-bg-card)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <div>
                <h3 style={{ fontSize: "17px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                  Recommended Time Slots
                </h3>
                <p style={{ fontSize: "13px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
                  High-capacity windows with fast courier turnaround
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate("slots")}
                className="btn-secondary"
                style={{ fontSize: "12px", padding: "6px 14px" }}
              >
                All Slots <ArrowRight size={13} />
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "16px"
              }}
            >
              {slots.slice(0, 3).map((slot) => (
                <div
                  key={slot.id}
                  style={{
                    backgroundColor: "var(--color-bg-main)",
                    borderRadius: "14px",
                    padding: "16px",
                    border: "1px solid var(--color-bg-card)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between"
                  }}
                >
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#2674E8", textTransform: "uppercase" }}>
                      {slot.day} · {slot.period}
                    </span>
                    <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--color-text-primary)", margin: "4px 0 6px" }}>
                      {slot.timeWindow}
                    </h4>
                    <span style={{ fontSize: "12px", color: "var(--color-success)", fontWeight: "600" }}>
                      {slot.available} slots available
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate("booking", { initialSlot: slot.timeWindow })}
                    className="btn-primary"
                    style={{ marginTop: "14px", padding: "8px 12px", fontSize: "12px" }}
                  >
                    Select Slot <ArrowRight size={13} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Activity Chart & Saved Addresses Row */}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "24px"
            }}
          >
            {/* Monthly Activity */}
            <div
              style={{
                backgroundColor: "var(--color-text-on-dark)",
                borderRadius: "18px",
                padding: "24px",
                border: "1px solid var(--color-bg-card)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                <TrendingUp size={18} color="#2674E8" />
                <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                  Delivery Activity Summary
                </h3>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "20px" }}>
                <div style={{ backgroundColor: "#F4F7FC", padding: "12px", borderRadius: "10px" }}>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-text-primary)" }}>08</div>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>Total This Month</div>
                </div>
                <div style={{ backgroundColor: "#F4F7FC", padding: "12px", borderRadius: "10px" }}>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-success)" }}>98.6%</div>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>On-Time Rate</div>
                </div>
                <div style={{ backgroundColor: "#F4F7FC", padding: "12px", borderRadius: "10px" }}>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-warning)" }}>4.9 ★</div>
                  <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>Courier Rating</div>
                </div>
              </div>

              {/* Bar Chart Visualization */}
              <div style={{ display: "flex", alignItems: "flex-end", height: "130px", gap: "16px", padding: "0 10px" }}>
                {[
                  { label: "W1", count: 4, height: "45%" },
                  { label: "W2", count: 8, height: "85%" },
                  { label: "W3", count: 6, height: "65%" },
                  { label: "W4", count: 7, height: "75%" },
                  { label: "W5", count: 5, height: "55%" }
                ].map((bar, idx) => (
                  <div key={idx} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end", gap: "6px" }}>
                    <div
                      style={{
                        width: "100%",
                        height: bar.height,
                        backgroundColor: "#2674E8",
                        borderRadius: "6px 6px 0 0",
                        transition: "height 0.3s ease"
                      }}
                    />
                    <span style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: "600" }}>{bar.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Saved Address Snapshot */}
            <div
              style={{
                backgroundColor: "var(--color-text-on-dark)",
                borderRadius: "18px",
                padding: "24px",
                border: "1px solid var(--color-bg-card)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <MapPin size={18} color="#2674E8" />
                    <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                      Primary Saved Address
                    </h3>
                  </div>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: "700",
                      backgroundColor: "#E8F8F0",
                      color: "var(--color-success)",
                      padding: "2px 8px",
                      borderRadius: "9999px"
                    }}
                  >
                    DEFAULT
                  </span>
                </div>

                <div
                  style={{
                    backgroundColor: "var(--color-bg-main)",
                    borderRadius: "12px",
                    padding: "16px",
                    border: "1px solid var(--color-bg-card)"
                  }}
                >
                  <strong style={{ fontSize: "14px", color: "var(--color-text-primary)" }}>
                    {addresses[0]?.label || "Home"} — {addresses[0]?.name || currentUser?.name}
                  </strong>
                  <p style={{ fontSize: "13px", color: "#5A6A85", margin: "4px 0 6px" }}>
                    {addresses[0]?.street || "Flat 402, Green Glen Layout, Bellandur"}
                  </p>
                  <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                    {addresses[0]?.city || "Bangalore"}, {addresses[0]?.state || "Karnataka"} - {addresses[0]?.pinCode || "560103"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("addresses")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "13px",
                  fontWeight: "700",
                  color: "#2674E8",
                  marginTop: "16px"
                }}
              >
                Manage All Saved Addresses <ArrowRight size={14} />
              </button>
            </div>
          </section>

          {/* Support Strip */}
          <section
            style={{
              backgroundColor: "#EDF4FF",
              borderRadius: "18px",
              padding: "24px 32px",
              border: "1px solid var(--color-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  backgroundColor: "#2674E8",
                  color: "var(--color-text-on-dark)",
                  display: "grid",
                  placeItems: "center"
                }}
              >
                <Headphones size={24} />
              </div>
              <div>
                <h4 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                  Need assistance with a scheduled delivery?
                </h4>
                <p style={{ fontSize: "13px", color: "#5A6A85", margin: "2px 0 0" }}>
                  Our 24/7 dedicated dispatch helpline is always ready to assist.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab("support")}
              className="btn-primary"
              style={{ padding: "10px 18px", fontSize: "13px" }}
            >
              Contact Support <ArrowRight size={14} />
            </button>
          </section>
        </div>
      )}

      {/* TAB 2: MY DELIVERIES */}
      {activeTab === "deliveries" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Controls Bar */}
          <div
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "16px",
              padding: "16px 20px",
              border: "1px solid var(--color-bg-card)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "14px"
            }}
          >
            {/* Search */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#F4F7FC",
                borderRadius: "10px",
                padding: "0 12px",
                height: "40px",
                width: "100%",
                maxWidth: "320px",
                border: "1px solid var(--color-bg-card)"
              }}
            >
              <Search size={16} color="var(--color-text-muted)" style={{ marginRight: "8px" }} />
              <input
                type="text"
                placeholder="Search by ID or item name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ border: "none", outline: "none", backgroundColor: "transparent", fontSize: "13px", width: "100%" }}
              />
            </div>

            {/* Filter Tabs */}
            <div style={{ display: "flex", gap: "6px" }}>
              {[
                { id: "all", label: "All" },
                { id: "active", label: "In Transit" },
                { id: "delivered", label: "Delivered" },
                { id: "failed", label: "Failed" }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: statusFilter === f.id ? "700" : "600",
                    backgroundColor: statusFilter === f.id ? "#2674E8" : "#F4F7FC",
                    color: statusFilter === f.id ? "var(--color-text-on-dark)" : "#5A6A85"
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Deliveries Grid */}
          {filteredDeliveries.length === 0 ? (
            <EmptyState
              title="No Deliveries Found"
              description="No shipments match your current search query or filter selection."
              actionLabel="Book a Delivery"
              onAction={() => onNavigate("booking")}
            />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                gap: "20px"
              }}
            >
              {filteredDeliveries.map((delivery) => (
                <DeliveryCard
                  key={delivery.id}
                  delivery={delivery}
                  onTrack={(id) => onNavigate("tracking", { trackingId: id })}
                  onReschedule={(d) => {
                    setSelectedDelivery(d);
                    setRescheduleModalOpen(true);
                  }}
                  onViewDetails={(d) => {
                    setSelectedDelivery(d);
                    setDetailsModalOpen(true);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SAVED ADDRESSES */}
      {activeTab === "addresses" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h3 style={{ fontSize: "20px", fontWeight: "800", color: "var(--color-text-primary)", margin: 0 }}>
                Saved Delivery Addresses
              </h3>
              <p style={{ fontSize: "14px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
                Manage destination locations for swift 1-click slot delivery.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setNewAddressModalOpen(true)}
              className="btn-primary"
              style={{ padding: "8px 16px", fontSize: "13px" }}
            >
              <Plus size={16} /> Add New Address
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "20px"
            }}
          >
            {addresses.map((addr) => (
              <div
                key={addr.id}
                style={{
                  backgroundColor: "var(--color-text-on-dark)",
                  borderRadius: "16px",
                  padding: "24px",
                  border: addr.isDefault ? "2px solid #2674E8" : "1px solid var(--color-bg-card)",
                  boxShadow: "0 2px 8px rgba(23, 43, 77, 0.04)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: "800",
                          backgroundColor: "#EDF4FF",
                          color: "#2674E8",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          textTransform: "uppercase"
                        }}
                      >
                        {addr.label}
                      </span>
                      <strong style={{ fontSize: "15px", color: "var(--color-text-primary)" }}>{addr.name}</strong>
                    </div>

                    {addr.isDefault && (
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          backgroundColor: "#E8F8F0",
                          color: "var(--color-success)",
                          padding: "2px 8px",
                          borderRadius: "9999px"
                        }}
                      >
                        DEFAULT
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: "14px", color: "#5A6A85", lineHeight: "1.5", margin: "0 0 8px" }}>
                    {addr.street}
                  </p>
                  <p style={{ fontSize: "13px", color: "var(--color-text-muted)", margin: "0 0 16px" }}>
                    {addr.city}, {addr.state} — <strong>{addr.pinCode}</strong> <br />
                    Phone: {addr.phone}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "14px",
                    borderTop: "1px solid #F0F4FA"
                  }}
                >
                  {!addr.isDefault ? (
                    <button
                      type="button"
                      onClick={() => handleSetDefaultAddress(addr.id)}
                      style={{ fontSize: "12px", fontWeight: "700", color: "#2674E8" }}
                    >
                      Set as Default
                    </button>
                  ) : (
                    <span style={{ fontSize: "12px", color: "var(--color-success)", fontWeight: "600" }}>✓ Default Address</span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    style={{ color: "var(--color-error)", padding: "4px" }}
                    aria-label="Delete address"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SETTINGS */}
      {activeTab === "settings" && (
        <div style={{ maxWidth: "700px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div>
            <h3 style={{ fontSize: "20px", fontWeight: "800", color: "var(--color-text-primary)", margin: 0 }}>
              Account Settings & Preferences
            </h3>
            <p style={{ fontSize: "14px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
              Manage notification channels, handover options, and security.
            </p>
          </div>

          {/* Profile Card */}
          <div
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid var(--color-bg-card)"
            }}
          >
            <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--color-text-primary)", marginBottom: "16px" }}>
              Profile Details
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div>
                <label style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: "600" }}>Full Name</label>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-primary)", marginTop: "2px" }}>
                  {currentUser?.name || "Parijat Chakraborty"}
                </div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: "600" }}>Email Address</label>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-primary)", marginTop: "2px" }}>
                  {currentUser?.email || "parijat@swiftslot.io"}
                </div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: "600" }}>Phone Number</label>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-primary)", marginTop: "2px" }}>
                  {currentUser?.phone || "+91 98765 43210"}
                </div>
              </div>
              <div>
                <label style={{ fontSize: "12px", color: "var(--color-text-muted)", fontWeight: "600" }}>Customer ID</label>
                <div style={{ fontSize: "14px", fontWeight: "700", color: "#2674E8", marginTop: "2px" }}>
                  {currentUser?.id || "CUST-9021"}
                </div>
              </div>
            </div>
          </div>

          {/* Delivery Handover Preferences */}
          <div
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid var(--color-bg-card)"
            }}
          >
            <h4 style={{ fontSize: "15px", fontWeight: "700", color: "var(--color-text-primary)", marginBottom: "16px" }}>
              Handover & Notification Channels
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {[
                { key: "emailAlerts", label: "Email Dispatch Alerts", sub: "Receive booking confirmation and slot reminders" },
                { key: "smsAlerts", label: "SMS Arrival Notifications", sub: "Get 15-minute advance notice when courier is near" },
                { key: "whatsappAlerts", label: "WhatsApp Live Updates", sub: "Instant delivery ETA and digital OTP slip" },
                { key: "leaveWithNeighbor", label: "Leave with Security / Neighbor if Unavailable", sub: "Authorized guard/neighbor OTP drop option" }
              ].map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: "12px",
                    borderBottom: "1px solid #F0F4FA"
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "14px", color: "var(--color-text-primary)" }}>{item.label}</strong>
                    <p style={{ fontSize: "12px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>{item.sub}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences[item.key]}
                    onChange={(e) => setPreferences({ ...preferences, [item.key]: e.target.checked })}
                    style={{ width: "18px", height: "18px", cursor: "pointer", accentColor: "#2674E8" }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SUPPORT */}
      {activeTab === "support" && (
        <div style={{ maxWidth: "700px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div>
            <h3 style={{ fontSize: "20px", fontWeight: "800", color: "var(--color-text-primary)", margin: 0 }}>
              Help & Dispatch Support
            </h3>
            <p style={{ fontSize: "14px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
              SwiftSlot Customer Care is operational 24/7.
            </p>
          </div>

          <div
            style={{
              backgroundColor: "var(--color-text-on-dark)",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid var(--color-bg-card)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
              <Headphones size={24} color="#2674E8" />
              <div>
                <h4 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                  Immediate Courier Contact
                </h4>
                <p style={{ fontSize: "12px", color: "var(--color-text-muted)", margin: 0 }}>
                  For real-time questions about packages currently out for delivery
                </p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
              <div style={{ backgroundColor: "#F4F7FC", padding: "14px", borderRadius: "10px" }}>
                <span style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: "700", textTransform: "uppercase" }}>Toll Free Line</span>
                <div style={{ fontSize: "16px", fontWeight: "800", color: "var(--color-text-primary)", marginTop: "2px" }}>1800-420-SWIFT</div>
              </div>
              <div style={{ backgroundColor: "#F4F7FC", padding: "14px", borderRadius: "10px" }}>
                <span style={{ fontSize: "11px", color: "var(--color-text-muted)", fontWeight: "700", textTransform: "uppercase" }}>Dispatch Email</span>
                <div style={{ fontSize: "15px", fontWeight: "800", color: "#2674E8", marginTop: "2px" }}>support@swiftslot.io</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => alert("Connecting to SwiftSlot AI dispatch assistant...")}
              className="btn-primary"
              style={{ width: "100%", padding: "12px", fontSize: "14px" }}
            >
              Start Live Support Chat
            </button>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        title={`Reschedule Slot: ${selectedDelivery?.id || ""}`}
      >
        <div>
          <p style={{ fontSize: "14px", color: "#5A6A85", marginBottom: "16px" }}>
            Select a new delivery date and guaranteed time window for <strong>{selectedDelivery?.packageName}</strong>.
          </p>

          {/* Date Picker Tabs */}
          <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
            {["Today", "Tomorrow", "16 Nov (Sun)"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setRescheduleDate(d)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: rescheduleDate === d ? "700" : "600",
                  backgroundColor: rescheduleDate === d ? "#2674E8" : "#F4F7FC",
                  color: rescheduleDate === d ? "var(--color-text-on-dark)" : "#5A6A85"
                }}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Available Slots List */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "24px" }}>
            {slots.slice(0, 4).map((slot) => {
              const isSelected = selectedRescheduleSlot?.id === slot.id;
              return (
                <div
                  key={slot.id}
                  onClick={() => setSelectedRescheduleSlot(slot)}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    backgroundColor: isSelected ? "#EDF4FF" : "var(--color-bg-main)",
                    border: `1px solid ${isSelected ? "#2674E8" : "var(--color-bg-card)"}`,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <Clock size={16} color={isSelected ? "#2674E8" : "var(--color-text-muted)"} />
                    <div>
                      <strong style={{ fontSize: "14px", color: "var(--color-text-primary)" }}>{slot.timeWindow}</strong>
                      <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>{slot.period} Window · {slot.available} slots left</div>
                    </div>
                  </div>
                  {isSelected && <Check size={18} color="#2674E8" strokeWidth={3} />}
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={() => setRescheduleModalOpen(false)}
              className="btn-secondary"
              style={{ flex: 1, padding: "10px" }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedRescheduleSlot}
              onClick={handleConfirmReschedule}
              className="btn-primary"
              style={{ flex: 1, padding: "10px" }}
            >
              Confirm Reschedule
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Address Modal */}
      <Modal
        isOpen={newAddressModalOpen}
        onClose={() => setNewAddressModalOpen(false)}
        title="Add New Delivery Address"
      >
        <form onSubmit={handleAddAddress} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
              Address Label
            </label>
            <input
              type="text"
              placeholder="e.g. Home, Office, Gym"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              style={{ width: "100%", height: "42px", borderRadius: "8px", border: "1px solid #D0DCEE", padding: "0 12px" }}
              required
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
              Street Address
            </label>
            <textarea
              rows={2}
              placeholder="Flat / Building / Landmark / Street"
              value={newAddr.street}
              onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
              style={{ width: "100%", borderRadius: "8px", border: "1px solid #D0DCEE", padding: "8px 12px", fontFamily: "inherit" }}
              required
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                PIN Code
              </label>
              <input
                type="text"
                placeholder="560103"
                value={newAddr.pinCode}
                onChange={(e) => setNewAddr({ ...newAddr, pinCode: e.target.value })}
                style={{ width: "100%", height: "42px", borderRadius: "8px", border: "1px solid #D0DCEE", padding: "0 12px" }}
                required
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", marginBottom: "4px" }}>
                City
              </label>
              <input
                type="text"
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                style={{ width: "100%", height: "42px", borderRadius: "8px", border: "1px solid #D0DCEE", padding: "0 12px" }}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: "10px", padding: "12px" }}>
            Save Address
          </button>
        </form>
      </Modal>

      {/* Delivery Details Modal */}
      <Modal
        isOpen={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        title={`Parcel Details: ${selectedDelivery?.id || ""}`}
      >
        {selectedDelivery && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h4 style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-primary)", margin: 0 }}>
                  {selectedDelivery.packageName}
                </h4>
                <p style={{ fontSize: "12px", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
                  Category: {selectedDelivery.category} · Weight: {selectedDelivery.weight}
                </p>
              </div>
              <StatusBadge status={selectedDelivery.status} />
            </div>

            <div style={{ backgroundColor: "var(--color-bg-main)", padding: "14px", borderRadius: "10px", border: "1px solid var(--color-bg-card)", fontSize: "13px" }}>
              <div style={{ marginBottom: "8px" }}>
                <strong>Scheduled Window:</strong> {selectedDelivery.date} ({selectedDelivery.slot})
              </div>
              <div style={{ marginBottom: "8px" }}>
                <strong>Sender:</strong> {selectedDelivery.sender.name} ({selectedDelivery.sender.city})
              </div>
              <div>
                <strong>Destination:</strong> {selectedDelivery.receiver.address}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setDetailsModalOpen(false);
                onNavigate("tracking", { trackingId: selectedDelivery.id });
              }}
              className="btn-primary"
              style={{ padding: "10px" }}
            >
              Open Full Tracking Timeline
            </button>
          </div>
        )}
      </Modal>
    </CustomerLayout>
  );
}
