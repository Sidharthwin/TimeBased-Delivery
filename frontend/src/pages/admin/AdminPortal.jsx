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
  Users,
  Search,
  Plus,
  Edit2,
  Power,
  Sliders,
  FileText,
  Settings,
  ShieldCheck,
  TrendingUp,
  RefreshCw,
  ExternalLink,
  ChevronRight
} from "lucide-react";

export default function AdminPortal({ initialTab = "overview" }) {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [deliveries, setDeliveries] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [deliverySearch, setDeliverySearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [customerSearch, setCustomerSearch] = useState("");

  // Modals
  const [createSlotModalOpen, setCreateSlotModalOpen] = useState(false);
  const [editSlotModalOpen, setEditSlotModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slotForm, setSlotForm] = useState({
    period: "Morning",
    timeWindow: "09:00 AM – 11:00 AM",
    capacity: 10,
    serviceArea: "Central Bangalore (560001 - 560038)"
  });

  const [detailModalDelivery, setDetailModalDelivery] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dList, sList, cList, aList] = await Promise.all([
        deliveryService.getAllDeliveries(),
        deliveryService.getTimeSlots(),
        deliveryService.getCustomers(),
        deliveryService.getAgents()
      ]);
      setDeliveries(dList);
      setTimeSlots(sList);
      setCustomers(cList);
      setAgents(aList);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load operations data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered deliveries
  const filteredDeliveries = deliveries.filter((d) => {
    const matchesSearch =
      d.trackingId.toLowerCase().includes(deliverySearch.toLowerCase()) ||
      d.customerName.toLowerCase().includes(deliverySearch.toLowerCase()) ||
      d.receiver?.name?.toLowerCase().includes(deliverySearch.toLowerCase()) ||
      d.packageDetails?.description?.toLowerCase().includes(deliverySearch.toLowerCase());

    if (statusFilter === "ALL") return matchesSearch;
    return matchesSearch && d.status === statusFilter;
  });

  // Slot calculations
  const totalCapacity = timeSlots.reduce((acc, s) => acc + s.capacity, 0);
  const totalBooked = timeSlots.reduce((acc, s) => acc + s.booked, 0);
  const slotUtilizationRate = totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0;

  // Create slot handler
  const handleCreateSlot = async (e) => {
    e.preventDefault();
    try {
      await deliveryService.createTimeSlot(slotForm);
      toast.success(`Created slot: ${slotForm.timeWindow}`);
      setCreateSlotModalOpen(false);
      setSlotForm({
        period: "Morning",
        timeWindow: "09:00 AM – 11:00 AM",
        capacity: 10,
        serviceArea: "Central Bangalore (560001 - 560038)"
      });
      await loadData();
    } catch (err) {
      toast.error("Failed to create slot");
    }
  };

  // Edit slot handler
  const handleOpenEditSlot = (slot) => {
    setSelectedSlot(slot);
    setSlotForm({
      period: slot.period,
      timeWindow: slot.timeWindow,
      capacity: slot.capacity,
      serviceArea: slot.serviceArea
    });
    setEditSlotModalOpen(true);
  };

  const handleUpdateSlot = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return;
    try {
      await deliveryService.updateTimeSlot(selectedSlot.id, {
        capacity: Number(slotForm.capacity),
        serviceArea: slotForm.serviceArea
      });
      toast.success(`Updated capacity for ${selectedSlot.timeWindow}`);
      setEditSlotModalOpen(false);
      setSelectedSlot(null);
      await loadData();
    } catch (err) {
      toast.error("Failed to update slot");
    }
  };

  // Toggle slot status
  const handleToggleSlot = async (slot) => {
    try {
      const updated = await deliveryService.toggleTimeSlotStatus(slot.id);
      toast.info(`Slot is now ${updated.status}`);
      await loadData();
    } catch (err) {
      toast.error("Failed to toggle slot");
    }
  };

  return (
    <AppLayout
      title={
        activeTab === "overview"
          ? "Operations Command Center"
          : activeTab === "deliveries"
          ? "All Deliveries Management"
          : activeTab === "customers"
          ? "Customers Directory"
          : activeTab === "agents"
          ? "Delivery Agent Fleet"
          : activeTab === "slots"
          ? "Time Slot Management"
          : activeTab === "reports"
          ? "Operations Reports & SLA"
          : "Platform Settings"
      }
      subtitle="SwiftSlot Fleet & Dispatch Orchestration"
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeTab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {/* Key Metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
            <StatCard
              icon={Package}
              title="Total Deliveries"
              value={deliveries.length}
              subtitle="All platform bookings"
              variant="blue"
            />
            <StatCard
              icon={Clock}
              title="Active In Transit"
              value={deliveries.filter((d) => ["OUT_FOR_DELIVERY", "IN_TRANSIT", "PICKED_UP"].includes(d.status)).length}
              subtitle="Parcels currently en route"
              variant="amber"
            />
            <StatCard
              icon={CheckCircle2}
              title="Delivered Successfully"
              value={deliveries.filter((d) => d.status === "DELIVERED").length}
              subtitle="Completed drops"
              variant="green"
            />
            <StatCard
              icon={AlertCircle}
              title="Delivery Issues"
              value={deliveries.filter((d) => d.status === "ISSUE").length}
              subtitle="Reschedules required"
              variant={deliveries.filter((d) => d.status === "ISSUE").length > 0 ? "red" : "navy"}
            />
            <StatCard
              icon={Truck}
              title="Active Fleet Couriers"
              value={agents.length}
              subtitle="On-duty staff"
              variant="blue"
            />
            <StatCard
              icon={Sliders}
              title="Slot Utilization"
              value={`${slotUtilizationRate}%`}
              subtitle={`${totalBooked} of ${totalCapacity} spots`}
              variant="green"
            />
          </div>

          {/* Live Dispatch Feed */}
          <div className="swiftslot-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                  Live Delivery Dispatch Monitor
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                  Real-time status of all active time-slot shipments
                </p>
              </div>

              <button
                onClick={() => setActiveTab("deliveries")}
                className="swiftslot-btn-secondary"
                style={{ padding: "6px 14px", fontSize: "13px" }}
              >
                View All Deliveries ({deliveries.length})
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--color-border)", color: "var(--color-text-muted)", textTransform: "uppercase", fontSize: "11px", letterSpacing: "0.5px" }}>
                    <th style={{ padding: "12px 14px" }}>Tracking ID</th>
                    <th style={{ padding: "12px 14px" }}>Customer</th>
                    <th style={{ padding: "12px 14px" }}>Destination</th>
                    <th style={{ padding: "12px 14px" }}>Guaranteed Slot</th>
                    <th style={{ padding: "12px 14px" }}>Assigned Courier</th>
                    <th style={{ padding: "12px 14px" }}>Status</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.slice(0, 5).map((del) => (
                    <tr key={del.id} style={{ borderBottom: "1px solid #F1F4F9" }}>
                      <td style={{ padding: "14px", fontWeight: "800", color: "var(--color-accent-primary)", fontFamily: "monospace" }}>
                        {del.trackingId}
                      </td>
                      <td style={{ padding: "14px", fontWeight: "600", color: "var(--color-bg-sidebar)" }}>
                        {del.customerName}
                      </td>
                      <td style={{ padding: "14px", color: "var(--color-text-muted)" }}>
                        {del.receiver?.name} — {del.receiver?.city}
                      </td>
                      <td style={{ padding: "14px" }}>
                        <span style={{ fontWeight: "700", color: "#E69A36", backgroundColor: "#FEF4E8", padding: "3px 8px", borderRadius: "6px" }}>
                          {del.slotTime}
                        </span>
                      </td>
                      <td style={{ padding: "14px", color: "var(--color-bg-sidebar)", fontWeight: "600" }}>
                        {del.agentName}
                      </td>
                      <td style={{ padding: "14px" }}>
                        <StatusBadge status={del.status} size="sm" />
                      </td>
                      <td style={{ padding: "14px", textAlign: "right" }}>
                        <button
                          onClick={() => setDetailModalDelivery(del)}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "6px",
                            backgroundColor: "#F1F4F9",
                            color: "var(--color-bg-sidebar)",
                            fontSize: "12px",
                            fontWeight: "600",
                            cursor: "pointer"
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: DELIVERIES ==================== */}
      {activeTab === "deliveries" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="swiftslot-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px", marginBottom: "18px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                  Deliveries Directory ({filteredDeliveries.length})
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                  Search and manage all customer parcel deliveries
                </p>
              </div>

              {/* Search & Filter Controls */}
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <Search size={15} color="var(--color-text-muted)" style={{ position: "absolute", left: "10px", top: "10px" }} />
                  <input
                    type="text"
                    placeholder="Search by ID, Customer..."
                    value={deliverySearch}
                    onChange={(e) => setDeliverySearch(e.target.value)}
                    style={{
                      padding: "8px 12px 8px 32px",
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                      fontSize: "13px",
                      outline: "none"
                    }}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid var(--color-border)",
                    fontSize: "13px",
                    backgroundColor: "var(--color-text-on-dark)",
                    outline: "none"
                  }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ORDER_PLACED">Order Booked</option>
                  <option value="ACCEPTED">Courier Assigned</option>
                  <option value="PICKED_UP">Picked Up</option>
                  <option value="IN_TRANSIT">In Transit</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="ISSUE">Delivery Issue</option>
                </select>
              </div>
            </div>

            {filteredDeliveries.length === 0 ? (
              <EmptyState
                title="No deliveries match search"
                description="Try clearing your search query or status filter."
              />
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--color-border)", color: "var(--color-text-muted)", textTransform: "uppercase", fontSize: "11px" }}>
                      <th style={{ padding: "12px 14px" }}>Tracking ID</th>
                      <th style={{ padding: "12px 14px" }}>Customer / Sender</th>
                      <th style={{ padding: "12px 14px" }}>Recipient Address</th>
                      <th style={{ padding: "12px 14px" }}>Time Slot Window</th>
                      <th style={{ padding: "12px 14px" }}>Assigned Courier</th>
                      <th style={{ padding: "12px 14px" }}>Status</th>
                      <th style={{ padding: "12px 14px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDeliveries.map((del) => (
                      <tr key={del.id} style={{ borderBottom: "1px solid #F1F4F9" }}>
                        <td style={{ padding: "14px", fontWeight: "800", color: "var(--color-accent-primary)", fontFamily: "monospace" }}>
                          {del.trackingId}
                        </td>
                        <td style={{ padding: "14px", fontWeight: "600", color: "var(--color-bg-sidebar)" }}>
                          {del.customerName}
                          <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>{del.customerPhone}</div>
                        </td>
                        <td style={{ padding: "14px", color: "var(--color-text-muted)" }}>
                          <strong style={{ color: "var(--color-bg-sidebar)" }}>{del.receiver?.name}</strong>
                          <div>{del.receiver?.street}, {del.receiver?.city}</div>
                        </td>
                        <td style={{ padding: "14px", fontWeight: "700", color: "#E69A36" }}>
                          {del.slotTime}
                          <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>{del.deliveryDate}</div>
                        </td>
                        <td style={{ padding: "14px", color: "var(--color-bg-sidebar)", fontWeight: "600" }}>
                          {del.agentName}
                        </td>
                        <td style={{ padding: "14px" }}>
                          <StatusBadge status={del.status} size="sm" />
                        </td>
                        <td style={{ padding: "14px", textAlign: "right" }}>
                          <button
                            onClick={() => setDetailModalDelivery(del)}
                            className="swiftslot-btn-secondary"
                            style={{ padding: "4px 10px", fontSize: "12px" }}
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CUSTOMERS ==================== */}
      {activeTab === "customers" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="swiftslot-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                  Registered Customers ({customers.length})
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                  Customers who schedule and receive parcels through SwiftSlot
                </p>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--color-border)", color: "var(--color-text-muted)", textTransform: "uppercase", fontSize: "11px" }}>
                    <th style={{ padding: "12px 14px" }}>Customer Name</th>
                    <th style={{ padding: "12px 14px" }}>Email</th>
                    <th style={{ padding: "12px 14px" }}>Phone</th>
                    <th style={{ padding: "12px 14px" }}>City</th>
                    <th style={{ padding: "12px 14px" }}>Total Bookings</th>
                    <th style={{ padding: "12px 14px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid #F1F4F9" }}>
                      <td style={{ padding: "14px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{c.name}</td>
                      <td style={{ padding: "14px", color: "var(--color-text-muted)" }}>{c.email}</td>
                      <td style={{ padding: "14px", color: "var(--color-text-muted)" }}>{c.phone}</td>
                      <td style={{ padding: "14px", color: "var(--color-bg-sidebar)" }}>{c.city}</td>
                      <td style={{ padding: "14px", fontWeight: "700", color: "var(--color-accent-primary)" }}>{c.totalDeliveries} Deliveries</td>
                      <td style={{ padding: "14px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: "#169B62", backgroundColor: "#E8F8F0", padding: "3px 8px", borderRadius: "9999px" }}>
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: DELIVERY AGENTS ==================== */}
      {activeTab === "agents" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="swiftslot-card">
            <h3 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Delivery Agent Fleet ({agents.length})
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: "13px", color: "var(--color-text-muted)" }}>
              Active on-duty field couriers and vehicle assignments
            </p>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--color-border)", color: "var(--color-text-muted)", textTransform: "uppercase", fontSize: "11px" }}>
                    <th style={{ padding: "12px 14px" }}>Agent Name</th>
                    <th style={{ padding: "12px 14px" }}>Assigned Vehicle</th>
                    <th style={{ padding: "12px 14px" }}>Service Zone</th>
                    <th style={{ padding: "12px 14px" }}>Rating</th>
                    <th style={{ padding: "12px 14px" }}>Completed Today</th>
                    <th style={{ padding: "12px 14px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((a) => (
                    <tr key={a.id} style={{ borderBottom: "1px solid #F1F4F9" }}>
                      <td style={{ padding: "14px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>
                        {a.name}
                        <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>{a.phone}</div>
                      </td>
                      <td style={{ padding: "14px", color: "var(--color-bg-sidebar)" }}>{a.vehicle}</td>
                      <td style={{ padding: "14px", color: "var(--color-text-muted)" }}>{a.zone}</td>
                      <td style={{ padding: "14px", fontWeight: "700", color: "#E69A36" }}>{a.rating} ★</td>
                      <td style={{ padding: "14px", fontWeight: "700", color: "#169B62" }}>{a.completedToday} drops</td>
                      <td style={{ padding: "14px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: "#169B62", backgroundColor: "#E8F8F0", padding: "3px 8px", borderRadius: "9999px" }}>
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: TIME SLOTS ==================== */}
      {activeTab === "slots" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                Delivery Time Slots ({timeSlots.length})
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                Manage available 2-hour arrival windows, maximum capacities, and active availability
              </p>
            </div>

            <button
              onClick={() => setCreateSlotModalOpen(true)}
              className="swiftslot-btn-primary"
            >
              <Plus size={16} /> Add New Slot
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
            {timeSlots.map((slot) => {
              const pct = Math.round((slot.booked / slot.capacity) * 100);
              return (
                <div
                  key={slot.id}
                  style={{
                    backgroundColor: "var(--color-text-on-dark)",
                    borderRadius: "16px",
                    border: "1px solid var(--color-border)",
                    padding: "20px",
                    boxShadow: "0 2px 8px rgba(20, 36, 58, 0.04)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>
                        {slot.period} Window
                      </div>
                      <div style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)", marginTop: "2px" }}>
                        {slot.timeWindow}
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>{slot.serviceArea}</div>
                    </div>

                    <StatusBadge status={slot.status} size="sm" />
                  </div>

                  {/* Capacity Bar */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                      <span style={{ color: "var(--color-text-muted)" }}>Capacity Booked</span>
                      <strong>{slot.booked} / {slot.capacity} spots ({pct}%)</strong>
                    </div>

                    <div style={{ height: "6px", backgroundColor: "#F1F4F9", borderRadius: "9999px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.min(100, pct)}%`,
                          backgroundColor: pct >= 100 ? "#E69A36" : "var(--color-accent-primary)",
                          borderRadius: "9999px"
                        }}
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", borderTop: "1px solid #F1F4F9", paddingTop: "12px" }}>
                    <button
                      onClick={() => handleOpenEditSlot(slot)}
                      className="swiftslot-btn-secondary"
                      style={{ padding: "6px 12px", fontSize: "12px" }}
                    >
                      <Edit2 size={13} /> Edit Capacity
                    </button>
                    <button
                      onClick={() => handleToggleSlot(slot)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: "600",
                        backgroundColor: slot.status === "Disabled" ? "#E8F8F0" : "#FDEEEE",
                        color: slot.status === "Disabled" ? "#169B62" : "#D9534F",
                        cursor: "pointer"
                      }}
                    >
                      <Power size={13} style={{ verticalAlign: "middle", marginRight: "4px" }} />
                      {slot.status === "Disabled" ? "Enable" : "Disable"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 6: REPORTS ==================== */}
      {activeTab === "reports" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "800px" }}>
          <div className="swiftslot-card">
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Operational Performance & SLA
            </h3>
            <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--color-text-muted)" }}>
              System audit summary for time-slot precision and delivery fulfillment
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
              <div style={{ padding: "16px", backgroundColor: "var(--color-bg-main)", borderRadius: "12px" }}>
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>On-Time Arrival Rate</div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "#169B62", marginTop: "4px" }}>99.4%</div>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)", marginTop: "2px" }}>Within chosen 2-hour window</div>
              </div>

              <div style={{ padding: "16px", backgroundColor: "var(--color-bg-main)", borderRadius: "12px" }}>
                <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Average Handover Duration</div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--color-accent-primary)", marginTop: "4px" }}>3.2 mins</div>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)", marginTop: "2px" }}>Doorstep verification</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 7: SETTINGS ==================== */}
      {activeTab === "settings" && (
        <div style={{ maxWidth: "600px", backgroundColor: "var(--color-text-on-dark)", borderRadius: "16px", border: "1px solid var(--color-border)", padding: "28px" }}>
          <h3 style={{ margin: "0 0 16px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
            Platform System Settings
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Allow Same-Day Booking</span>
              <strong style={{ color: "#169B62" }}>Enabled (Cutoff 2:00 PM)</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Strict 2-Hour Slot Window Enforcement</span>
              <strong style={{ color: "#169B62" }}>Active</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Default Capacity per Slot</span>
              <strong>10 Packages</strong>
            </div>
          </div>
        </div>
      )}

      {/* CREATE SLOT MODAL */}
      <Modal
        isOpen={createSlotModalOpen}
        onClose={() => setCreateSlotModalOpen(false)}
        title="Add New Delivery Time Slot"
      >
        <form onSubmit={handleCreateSlot} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
              Period Window
            </label>
            <select
              value={slotForm.period}
              onChange={(e) => setSlotForm({ ...slotForm, period: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px", backgroundColor: "var(--color-text-on-dark)" }}
            >
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="Evening">Evening</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
              2-Hour Time Window Label
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 09:00 AM – 11:00 AM"
              value={slotForm.timeWindow}
              onChange={(e) => setSlotForm({ ...slotForm, timeWindow: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
              Max Capacity (Number of Packages)
            </label>
            <input
              type="number"
              min="1"
              max="50"
              required
              value={slotForm.capacity}
              onChange={(e) => setSlotForm({ ...slotForm, capacity: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
              Service Area / Zone Coverage
            </label>
            <input
              type="text"
              required
              value={slotForm.serviceArea}
              onChange={(e) => setSlotForm({ ...slotForm, serviceArea: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
            <button
              type="button"
              onClick={() => setCreateSlotModalOpen(false)}
              className="swiftslot-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="swiftslot-btn-primary"
            >
              Create Slot
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT SLOT MODAL */}
      <Modal
        isOpen={editSlotModalOpen}
        onClose={() => setEditSlotModalOpen(false)}
        title="Edit Time Slot Capacity"
      >
        {selectedSlot && (
          <form onSubmit={handleUpdateSlot} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ backgroundColor: "var(--color-bg-main)", padding: "12px", borderRadius: "8px", fontSize: "13px" }}>
              <strong>{selectedSlot.timeWindow}</strong> ({selectedSlot.period})
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
                Max Capacity
              </label>
              <input
                type="number"
                min={selectedSlot.booked}
                max="50"
                required
                value={slotForm.capacity}
                onChange={(e) => setSlotForm({ ...slotForm, capacity: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
              />
              <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                Currently booked: {selectedSlot.booked} spots
              </span>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
                Service Area
              </label>
              <input
                type="text"
                value={slotForm.serviceArea}
                onChange={(e) => setSlotForm({ ...slotForm, serviceArea: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                onClick={() => setEditSlotModalOpen(false)}
                className="swiftslot-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="swiftslot-btn-primary"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* DETAIL MODAL */}
      <Modal
        isOpen={Boolean(detailModalDelivery)}
        onClose={() => setDetailModalDelivery(null)}
        title={`Shipment Audit: ${detailModalDelivery?.trackingId || ""}`}
      >
        {detailModalDelivery && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)", paddingBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>STATUS</div>
                <StatusBadge status={detailModalDelivery.status} />
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>ASSIGNED SLOT</div>
                <div style={{ fontWeight: "700", color: "#E69A36" }}>{detailModalDelivery.slotTime}</div>
              </div>
            </div>

            <div style={{ fontSize: "13px", lineHeight: "1.6" }}>
              <div><strong>Sender:</strong> {detailModalDelivery.sender?.name} ({detailModalDelivery.sender?.phone})</div>
              <div><strong>Recipient:</strong> {detailModalDelivery.receiver?.name} ({detailModalDelivery.receiver?.phone})</div>
              <div><strong>Destination:</strong> {detailModalDelivery.receiver?.street}, {detailModalDelivery.receiver?.city}</div>
              <div><strong>Assigned Courier:</strong> {detailModalDelivery.agentName} ({detailModalDelivery.agentPhone})</div>
            </div>

            <TrackingTimeline timeline={detailModalDelivery.timeline} />
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
