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
  CalendarCheck,
  Clock,
  Search,
  MapPin,
  Bookmark,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Phone,
  ShieldCheck,
  AlertCircle,
  Copy,
  Plus,
  Trash2,
  ExternalLink,
  ChevronRight,
  Info
} from "lucide-react";

export default function CustomerPortal({ initialTab = "overview", initialTrackingId = null }) {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [deliveries, setDeliveries] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tracking tab state
  const [trackingSearchInput, setTrackingSearchInput] = useState(initialTrackingId || "");
  const [searchedDelivery, setSearchedDelivery] = useState(null);
  const [trackingError, setTrackingError] = useState("");

  // Detail Modal
  const [detailModalDelivery, setDetailModalDelivery] = useState(null);

  // Add Address Modal
  const [addAddressModalOpen, setAddAddressModalOpen] = useState(false);
  const [newAddressForm, setNewAddressForm] = useState({
    label: "Home",
    recipientName: user?.name || "Parijat Chakraborty",
    phone: user?.phone || "+91 98765 43210",
    street: "",
    city: "Bangalore",
    state: "Karnataka",
    pinCode: "560103",
    landmark: "",
    isDefault: false
  });

  // 6-Step Booking Wizard State
  const [bookingStep, setBookingStep] = useState(1);
  const [bookingForm, setBookingForm] = useState({
    description: "",
    category: "Electronics",
    weight: "1.0",
    isFragile: false,
    senderName: user?.name || "Parijat Chakraborty",
    senderPhone: user?.phone || "+91 98765 43210",
    senderStreet: "Flat 402, Green Glen Layout, Bellandur",
    senderCity: "Bangalore",
    senderPinCode: "560103",
    receiverName: "",
    receiverPhone: "",
    receiverStreet: "",
    receiverCity: "Bangalore",
    receiverPinCode: "560038",
    deliveryDate: "Tomorrow",
    slotTime: "10:00 AM – 12:00 PM"
  });
  const [bookingConfirmedDelivery, setBookingConfirmedDelivery] = useState(null);
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dList, sList, aList] = await Promise.all([
        deliveryService.getCustomerDeliveries(user?.id),
        deliveryService.getTimeSlots(),
        deliveryService.getSavedAddresses(user?.id)
      ]);
      setDeliveries(dList);
      setTimeSlots(sList);
      setSavedAddresses(aList);

      // If initial tracking ID provided
      if (initialTrackingId) {
        const found = dList.find((d) => d.trackingId === initialTrackingId || d.id === initialTrackingId);
        if (found) setSearchedDelivery(found);
      } else if (dList.length > 0 && !searchedDelivery) {
        setSearchedDelivery(dList[0]);
        setTrackingSearchInput(dList[0].trackingId);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load delivery data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  // Deliveries segmentation
  const activeDelivery = deliveries.find((d) => ["OUT_FOR_DELIVERY", "IN_TRANSIT", "PICKED_UP"].includes(d.status));
  const upcomingDelivery = deliveries.find((d) => ["ORDER_PLACED", "ACCEPTED"].includes(d.status));
  const recentDeliveries = deliveries.slice(0, 4);

  // Search tracking parcel
  const handleTrackSearch = async (e) => {
    if (e) e.preventDefault();
    setTrackingError("");
    if (!trackingSearchInput.trim()) {
      setTrackingError("Please enter a valid tracking ID (e.g. SWIFT-8921)");
      return;
    }
    const found = await deliveryService.getDeliveryByTrackingId(trackingSearchInput.trim());
    if (found) {
      setSearchedDelivery(found);
      setTrackingError("");
    } else {
      setTrackingError(`No shipment found matching "${trackingSearchInput}". Check your tracking ID.`);
    }
  };

  // Quick Tracking selection from cards
  const handleSelectTracking = (delivery) => {
    setSearchedDelivery(delivery);
    setTrackingSearchInput(delivery.trackingId);
    setActiveTab("track_parcel");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Saved Address selection during booking
  const handleApplySavedAddress = (addr) => {
    setBookingForm((prev) => ({
      ...prev,
      receiverName: addr.recipientName,
      receiverPhone: addr.phone,
      receiverStreet: addr.street,
      receiverCity: addr.city,
      receiverPinCode: addr.pinCode
    }));
    toast.info(`Applied address: ${addr.label}`);
  };

  // Booking step validation
  const handleNextBookingStep = () => {
    if (bookingStep === 1) {
      if (!bookingForm.description.trim()) {
        toast.error("Please enter a description for your package.");
        return;
      }
    } else if (bookingStep === 2) {
      if (!bookingForm.senderStreet.trim() || !bookingForm.senderPinCode.trim()) {
        toast.error("Please provide full pickup street address and postal PIN code.");
        return;
      }
    } else if (bookingStep === 3) {
      if (!bookingForm.receiverName.trim() || !bookingForm.receiverPhone.trim() || !bookingForm.receiverStreet.trim()) {
        toast.error("Please enter the recipient's name, phone number, and delivery address.");
        return;
      }
    }
    setBookingStep((prev) => Math.min(6, prev + 1));
  };

  // Complete Booking Submission
  const handleConfirmBooking = async () => {
    setIsSubmittingBooking(true);
    try {
      const created = await deliveryService.createDelivery({
        customerId: user?.id,
        customerName: user?.name,
        customerPhone: user?.phone,
        sender: {
          name: bookingForm.senderName,
          phone: bookingForm.senderPhone,
          street: bookingForm.senderStreet,
          city: bookingForm.senderCity,
          pinCode: bookingForm.senderPinCode
        },
        receiver: {
          name: bookingForm.receiverName,
          phone: bookingForm.receiverPhone,
          street: bookingForm.receiverStreet,
          city: bookingForm.receiverCity,
          pinCode: bookingForm.receiverPinCode
        },
        packageDetails: {
          description: bookingForm.description,
          weight: bookingForm.weight,
          category: bookingForm.category,
          isFragile: bookingForm.isFragile
        },
        deliveryDate: bookingForm.deliveryDate,
        slotTime: bookingForm.slotTime,
        price: 140
      });

      setBookingConfirmedDelivery(created);
      toast.success(`Delivery booked successfully! Tracking ID: ${created.trackingId}`);
      await loadData();
    } catch (err) {
      console.error(err);
      toast.error("Booking submission failed. Please try again.");
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // Reset Booking Form
  const handleResetBooking = () => {
    setBookingConfirmedDelivery(null);
    setBookingStep(1);
    setBookingForm({
      description: "",
      category: "Electronics",
      weight: "1.0",
      isFragile: false,
      senderName: user?.name || "Parijat Chakraborty",
      senderPhone: user?.phone || "+91 98765 43210",
      senderStreet: "Flat 402, Green Glen Layout, Bellandur",
      senderCity: "Bangalore",
      senderPinCode: "560103",
      receiverName: "",
      receiverPhone: "",
      receiverStreet: "",
      receiverCity: "Bangalore",
      receiverPinCode: "560038",
      deliveryDate: "Tomorrow",
      slotTime: "10:00 AM – 12:00 PM"
    });
  };

  // Add Address Handler
  const handleCreateAddress = async (e) => {
    e.preventDefault();
    if (!newAddressForm.street.trim() || !newAddressForm.pinCode.trim()) {
      toast.error("Please enter a street address and PIN code.");
      return;
    }
    await deliveryService.addSavedAddress(user?.id, newAddressForm);
    toast.success("Saved address added successfully");
    setAddAddressModalOpen(false);
    setNewAddressForm({
      label: "Home",
      recipientName: user?.name || "Parijat Chakraborty",
      phone: user?.phone || "+91 98765 43210",
      street: "",
      city: "Bangalore",
      state: "Karnataka",
      pinCode: "560103",
      landmark: "",
      isDefault: false
    });
    await loadData();
  };

  const handleDeleteAddress = async (addrId) => {
    await deliveryService.deleteSavedAddress(user?.id, addrId);
    toast.info("Saved address removed");
    await loadData();
  };

  const copyToClipboard = (text) => {
    navigator.clipboard?.writeText(text);
    toast.success(`Copied "${text}" to clipboard`);
  };

  return (
    <AppLayout
      title={
        activeTab === "overview"
          ? `Welcome back, ${user?.name?.split(" ")[0] || "Customer"}!`
          : activeTab === "my_deliveries"
          ? "My Deliveries"
          : activeTab === "book_delivery"
          ? "Book a Delivery"
          : activeTab === "track_parcel"
          ? "Track a Parcel"
          : activeTab === "saved_addresses"
          ? "Saved Addresses"
          : "Help & Support"
      }
      subtitle={
        activeTab === "overview"
          ? "Schedule or track your deliveries with guaranteed 2-hour arrival windows."
          : activeTab === "book_delivery"
          ? "Choose your parcel details, recipient destination, and guaranteed 2-hour arrival slot."
          : "SwiftSlot — Your delivery. Your time. Your choice."
      }
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeTab === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          {/* Welcome Action Bar */}
          <div
            style={{
              backgroundColor: "var(--color-bg-sidebar)",
              borderRadius: "18px",
              padding: "28px 32px",
              color: "var(--color-text-on-dark)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "20px",
              backgroundImage: "radial-gradient(circle at top right, rgba(40, 111, 232, 0.25) 0%, transparent 60%)"
            }}
          >
            <div style={{ maxWidth: "560px" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "4px 10px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(40, 111, 232, 0.2)",
                  color: "#60A5FA",
                  fontSize: "12px",
                  fontWeight: "700",
                  marginBottom: "12px"
                }}
              >
                <Clock size={13} /> Guaranteed 2-Hour Delivery Slots
              </div>
              <h2 style={{ fontSize: "24px", fontWeight: "800", margin: "0 0 8px", letterSpacing: "-0.5px" }}>
                Deliveries that fit your life.
              </h2>
              <p style={{ margin: 0, fontSize: "14px", color: "#9AA6BA", lineHeight: "1.5" }}>
                Book local parcel deliveries in exact 2-hour windows with guaranteed arrival times and live milestone updates.
              </p>
            </div>

            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button
                onClick={() => setActiveTab("book_delivery")}
                className="swiftslot-btn-primary"
                style={{ padding: "12px 24px", fontSize: "15px" }}
              >
                <CalendarCheck size={18} /> Book a Delivery
              </button>
              <button
                onClick={() => setActiveTab("track_parcel")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "12px 20px",
                  borderRadius: "12px",
                  backgroundColor: "rgba(255, 255, 255, 0.1)",
                  color: "var(--color-text-on-dark)",
                  fontSize: "14px",
                  fontWeight: "600",
                  border: "1px solid rgba(255, 255, 255, 0.18)",
                  cursor: "pointer",
                  transition: "background 0.15s ease"
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.18)")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.1)")}
              >
                <Search size={16} /> Track a Parcel
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "18px" }}>
            <StatCard
              icon={Package}
              title="Total Shipments"
              value={deliveries.length}
              subtitle="All time parcel bookings"
              variant="blue"
            />
            <StatCard
              icon={Clock}
              title="Active In Transit"
              value={deliveries.filter((d) => ["OUT_FOR_DELIVERY", "IN_TRANSIT", "PICKED_UP"].includes(d.status)).length}
              subtitle="Parcels currently moving"
              variant="amber"
            />
            <StatCard
              icon={CheckCircle2}
              title="Delivered Safely"
              value={deliveries.filter((d) => d.status === "DELIVERED").length}
              subtitle="Handed over to recipients"
              variant="green"
            />
            <StatCard
              icon={Bookmark}
              title="Saved Addresses"
              value={savedAddresses.length}
              subtitle="Quick destination shortcuts"
              variant="navy"
            />
          </div>

          {/* Active Spotlight Delivery */}
          {activeDelivery && (
            <div
              style={{
                backgroundColor: "var(--color-text-on-dark)",
                borderRadius: "16px",
                border: "2px solid var(--color-border)",
                padding: "24px",
                boxShadow: "0 8px 24px rgba(40, 111, 232, 0.08)"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--color-accent-primary)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Active Delivery In Progress
                  </span>
                  <StatusBadge status={activeDelivery.status} />
                </div>
                <button
                  onClick={() => handleSelectTracking(activeDelivery)}
                  className="swiftslot-btn-secondary"
                  style={{ padding: "6px 14px", fontSize: "13px" }}
                >
                  View Full Tracking <ArrowRight size={14} />
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" }}>
                <div>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Tracking ID</div>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)", fontFamily: "monospace", display: "flex", alignItems: "center", gap: "8px", marginTop: "2px" }}>
                    {activeDelivery.trackingId}
                    <button
                      onClick={() => copyToClipboard(activeDelivery.trackingId)}
                      title="Copy Tracking ID"
                      style={{ color: "var(--color-text-muted)", cursor: "pointer", padding: "2px" }}
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                  <div style={{ fontSize: "14px", color: "var(--color-bg-sidebar)", fontWeight: "600", marginTop: "4px" }}>
                    {activeDelivery.packageDetails?.description}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Arrival Time Slot</div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "15px", fontWeight: "700", color: "#E69A36", backgroundColor: "#FEF4E8", padding: "4px 10px", borderRadius: "8px", marginTop: "4px" }}>
                    <Clock size={16} /> {activeDelivery.slotTime}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-muted)", marginTop: "4px" }}>
                    Guaranteed today before {activeDelivery.slotTime.split("–")[1] || "4:00 PM"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Delivering To</div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-bg-sidebar)", marginTop: "2px" }}>
                    {activeDelivery.receiver?.name}
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>
                    {activeDelivery.receiver?.street}, {activeDelivery.receiver?.pinCode}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Assigned Courier</div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-bg-sidebar)", marginTop: "2px" }}>
                    {activeDelivery.agentName}
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--color-accent-primary)", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                    <Phone size={13} /> {activeDelivery.agentPhone}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent Deliveries & Upcoming */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px" }}>
            {/* Left: Recent Deliveries List */}
            <div className="swiftslot-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>
                    Recent Deliveries
                  </h3>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--color-text-muted)" }}>Your latest package activity</p>
                </div>
                <button
                  onClick={() => setActiveTab("my_deliveries")}
                  style={{ fontSize: "13px", fontWeight: "600", color: "var(--color-accent-primary)", cursor: "pointer" }}
                >
                  View All ({deliveries.length})
                </button>
              </div>

              {deliveries.length === 0 ? (
                <EmptyState
                  title="No deliveries yet"
                  description="You haven't scheduled any deliveries. Book your first 2-hour slot delivery today!"
                  actionLabel="Book a Delivery"
                  onAction={() => setActiveTab("book_delivery")}
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {recentDeliveries.map((del) => (
                    <div
                      key={del.id}
                      onClick={() => handleSelectTracking(del)}
                      style={{
                        padding: "14px 16px",
                        borderRadius: "12px",
                        border: "1px solid var(--color-border)",
                        backgroundColor: "var(--color-bg-main)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        cursor: "pointer",
                        transition: "all 0.15s ease"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "var(--color-text-on-dark)";
                        e.currentTarget.style.borderColor = "var(--color-border)";
                        e.currentTarget.style.boxShadow = "0 4px 12px rgba(20, 36, 58, 0.05)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "var(--color-bg-main)";
                        e.currentTarget.style.borderColor = "var(--color-border)";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                        <div
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "10px",
                            backgroundColor: "var(--color-bg-card-secondary)",
                            color: "var(--color-accent-primary)",
                            display: "grid",
                            placeItems: "center"
                          }}
                        >
                          <Package size={20} />
                        </div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontWeight: "700", fontSize: "14px", color: "var(--color-bg-sidebar)", fontFamily: "monospace" }}>
                              {del.trackingId}
                            </span>
                            <StatusBadge status={del.status} size="sm" />
                          </div>
                          <div style={{ fontSize: "13px", color: "var(--color-text-muted)", marginTop: "2px" }}>
                            {del.packageDetails?.description?.slice(0, 32)}...
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)" }}>{del.slotTime}</div>
                        <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>{del.deliveryDate}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Quick Shortcuts & Saved Address */}
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              {/* Upcoming Delivery Card */}
              {upcomingDelivery && upcomingDelivery.id !== activeDelivery?.id && (
                <div style={{ backgroundColor: "var(--color-text-on-dark)", borderRadius: "16px", border: "1px solid var(--color-border)", padding: "20px" }}>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase", marginBottom: "4px" }}>
                    Scheduled Ahead
                  </div>
                  <h4 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>
                    Upcoming: {upcomingDelivery.slotTime}
                  </h4>
                  <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--color-text-muted)" }}>
                    To {upcomingDelivery.receiver?.name} on {upcomingDelivery.deliveryDate}
                  </p>
                  <button
                    onClick={() => handleSelectTracking(upcomingDelivery)}
                    className="swiftslot-btn-secondary"
                    style={{ padding: "6px 14px", fontSize: "12px" }}
                  >
                    Track Shipment <ChevronRight size={13} />
                  </button>
                </div>
              )}

              {/* Saved Address Shortcut */}
              <div className="swiftslot-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <h4 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "var(--color-bg-sidebar)", display: "flex", alignItems: "center", gap: "6px" }}>
                    <Bookmark size={16} color="var(--color-accent-primary)" /> Saved Addresses ({savedAddresses.length})
                  </h4>
                  <button
                    onClick={() => setActiveTab("saved_addresses")}
                    style={{ fontSize: "12px", fontWeight: "600", color: "var(--color-accent-primary)", cursor: "pointer" }}
                  >
                    Manage
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {savedAddresses.slice(0, 2).map((addr) => (
                    <div
                      key={addr.id}
                      style={{
                        padding: "10px 12px",
                        backgroundColor: "var(--color-bg-main)",
                        borderRadius: "10px",
                        fontSize: "13px"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <strong style={{ color: "var(--color-bg-sidebar)" }}>{addr.label}</strong>
                        {addr.isDefault && (
                          <span style={{ fontSize: "10px", fontWeight: "700", color: "#169B62", backgroundColor: "#E8F8F0", padding: "2px 6px", borderRadius: "4px" }}>
                            Default
                          </span>
                        )}
                      </div>
                      <div style={{ color: "var(--color-text-muted)", fontSize: "12px", marginTop: "2px" }}>
                        {addr.street}, {addr.pinCode}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer Support Shortcut */}
              <div
                style={{
                  backgroundColor: "var(--color-bg-card-secondary)",
                  borderRadius: "16px",
                  padding: "18px 20px",
                  border: "1px solid var(--color-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--color-bg-sidebar)" }}>Need help with a package?</div>
                  <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Our logistics helpline is live 24/7</div>
                </div>
                <button
                  onClick={() => setActiveTab("support")}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    backgroundColor: "var(--color-accent-primary)",
                    color: "var(--color-text-on-dark)",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: "pointer"
                  }}
                >
                  Contact Support
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: MY DELIVERIES ==================== */}
      {activeTab === "my_deliveries" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                All Shipments ({deliveries.length})
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                View, track, or review the status of your booked time-slot deliveries
              </p>
            </div>

            <button
              onClick={() => setActiveTab("book_delivery")}
              className="swiftslot-btn-primary"
            >
              <Plus size={16} /> Book a Delivery
            </button>
          </div>

          {deliveries.length === 0 ? (
            <EmptyState
              title="No deliveries found"
              description="You have no recorded deliveries. Book a time slot to get started!"
              actionLabel="Book a Delivery"
              onAction={() => setActiveTab("book_delivery")}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {deliveries.map((del) => (
                <div
                  key={del.id}
                  style={{
                    backgroundColor: "var(--color-text-on-dark)",
                    borderRadius: "14px",
                    border: "1px solid var(--color-border)",
                    padding: "20px",
                    boxShadow: "0 2px 8px rgba(20, 36, 58, 0.04)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <span style={{ fontSize: "17px", fontWeight: "800", color: "var(--color-accent-primary)", fontFamily: "monospace" }}>
                        {del.trackingId}
                      </span>
                      <StatusBadge status={del.status} />
                      <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Booked: {del.createdAt}</span>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => handleSelectTracking(del)}
                        className="swiftslot-btn-primary"
                        style={{ padding: "6px 14px", fontSize: "12px" }}
                      >
                        Track Status
                      </button>
                      <button
                        onClick={() => setDetailModalDelivery(del)}
                        className="swiftslot-btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                      >
                        View Details
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", backgroundColor: "var(--color-bg-main)", padding: "14px 16px", borderRadius: "10px", fontSize: "13px" }}>
                    <div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Package</div>
                      <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{del.packageDetails?.description}</div>
                      <div style={{ color: "var(--color-text-muted)", fontSize: "12px" }}>{del.packageDetails?.weight} · {del.packageDetails?.category}</div>
                    </div>

                    <div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Delivery Window</div>
                      <div style={{ fontWeight: "700", color: "#E69A36", display: "flex", alignItems: "center", gap: "4px" }}>
                        <Clock size={13} /> {del.slotTime}
                      </div>
                      <div style={{ color: "var(--color-text-muted)", fontSize: "12px" }}>{del.deliveryDate}</div>
                    </div>

                    <div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Recipient</div>
                      <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{del.receiver?.name}</div>
                      <div style={{ color: "var(--color-text-muted)", fontSize: "12px" }}>{del.receiver?.street}, {del.receiver?.city}</div>
                    </div>

                    <div>
                      <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>Courier Staff</div>
                      <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{del.agentName || "Assigned by Depot"}</div>
                      <div style={{ color: "var(--color-accent-primary)", fontSize: "12px" }}>{del.agentPhone || "+91 98450 12345"}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: 6-STEP BOOKING WIZARD ==================== */}
      {activeTab === "book_delivery" && (
        <div style={{ maxWidth: "780px", margin: "0 auto" }}>
          {bookingConfirmedDelivery ? (
            /* Booking Confirmation Screen */
            <div
              style={{
                backgroundColor: "var(--color-text-on-dark)",
                borderRadius: "20px",
                border: "1px solid var(--color-border)",
                padding: "40px",
                textAlign: "center",
                boxShadow: "0 10px 30px rgba(20, 36, 58, 0.08)"
              }}
            >
              <div
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  backgroundColor: "#E8F8F0",
                  color: "#169B62",
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 18px"
                }}
              >
                <CheckCircle2 size={36} />
              </div>

              <h2 style={{ fontSize: "24px", fontWeight: "800", color: "var(--color-bg-sidebar)", margin: "0 0 8px" }}>
                Delivery Booked Successfully!
              </h2>
              <p style={{ fontSize: "14px", color: "var(--color-text-muted)", maxWidth: "460px", margin: "0 auto 24px" }}>
                Your package has been registered with a guaranteed arrival time window.
              </p>

              {/* Summary Card */}
              <div
                style={{
                  backgroundColor: "var(--color-bg-main)",
                  borderRadius: "14px",
                  border: "1px solid var(--color-border)",
                  padding: "20px",
                  textAlign: "left",
                  marginBottom: "28px"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", borderBottom: "1px solid var(--color-border)", paddingBottom: "12px" }}>
                  <div>
                    <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>TRACKING ID</div>
                    <div style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-accent-primary)", fontFamily: "monospace" }}>
                      {bookingConfirmedDelivery.trackingId}
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(bookingConfirmedDelivery.trackingId)}
                    className="swiftslot-btn-secondary"
                    style={{ padding: "6px 12px", fontSize: "12px" }}
                  >
                    <Copy size={13} /> Copy ID
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", fontSize: "13px" }}>
                  <div>
                    <span style={{ color: "var(--color-text-muted)" }}>Delivery Slot:</span>{" "}
                    <strong style={{ color: "#E69A36" }}>{bookingConfirmedDelivery.slotTime}</strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--color-text-muted)" }}>Delivery Date:</span>{" "}
                    <strong>{bookingConfirmedDelivery.deliveryDate}</strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--color-text-muted)" }}>Recipient:</span>{" "}
                    <strong>{bookingConfirmedDelivery.receiver?.name}</strong>
                  </div>
                  <div>
                    <span style={{ color: "var(--color-text-muted)" }}>Address:</span>{" "}
                    <strong>{bookingConfirmedDelivery.receiver?.street}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "center", gap: "14px", flexWrap: "wrap" }}>
                <button
                  onClick={() => handleSelectTracking(bookingConfirmedDelivery)}
                  className="swiftslot-btn-primary"
                  style={{ padding: "12px 24px" }}
                >
                  <Search size={16} /> Track This Package
                </button>
                <button
                  onClick={handleResetBooking}
                  className="swiftslot-btn-secondary"
                  style={{ padding: "12px 24px" }}
                >
                  Book Another Parcel
                </button>
              </div>
            </div>
          ) : (
            /* 6-Step Guided Flow Container */
            <div className="swiftslot-card">
              {/* Step Navigation Progress Stepper */}
              <div style={{ marginBottom: "28px", borderBottom: "1px solid var(--color-border)", paddingBottom: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-accent-primary)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Step {bookingStep} of 6
                  </span>
                  <span style={{ fontSize: "13px", color: "var(--color-text-muted)", fontWeight: "600" }}>
                    {bookingStep === 1 && "Package Details"}
                    {bookingStep === 2 && "Pickup Address"}
                    {bookingStep === 3 && "Delivery Address"}
                    {bookingStep === 4 && "Choose Delivery Date"}
                    {bookingStep === 5 && "Select 2-Hour Time Slot"}
                    {bookingStep === 6 && "Review & Confirm"}
                  </span>
                </div>

                {/* Progress bar */}
                <div style={{ height: "6px", backgroundColor: "var(--color-border)", borderRadius: "9999px", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      width: `${(bookingStep / 6) * 100}%`,
                      backgroundColor: "var(--color-accent-primary)",
                      borderRadius: "9999px",
                      transition: "width 0.25s ease"
                    }}
                  />
                </div>
              </div>

              {/* STEP 1: PACKAGE DETAILS */}
              {bookingStep === 1 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                    1. What are you sending?
                  </h3>
                  <p style={{ margin: "-8px 0 10px", fontSize: "13px", color: "var(--color-text-muted)" }}>
                    Tell us what package you would like us to pick up and deliver.
                  </p>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                      Package Description *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sony Wireless Headphones, Birthday Gift Box, Documents"
                      value={bookingForm.description}
                      onChange={(e) => setBookingForm({ ...bookingForm, description: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "11px 14px",
                        borderRadius: "10px",
                        border: "1px solid var(--color-border)",
                        fontSize: "14px",
                        outline: "none"
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Category
                      </label>
                      <select
                        value={bookingForm.category}
                        onChange={(e) => setBookingForm({ ...bookingForm, category: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "11px 14px",
                          borderRadius: "10px",
                          border: "1px solid var(--color-border)",
                          fontSize: "14px",
                          backgroundColor: "var(--color-text-on-dark)",
                          outline: "none"
                        }}
                      >
                        <option value="Electronics">Electronics</option>
                        <option value="Documents">Important Documents</option>
                        <option value="Perishable / Food">Food & Confectionery</option>
                        <option value="Apparel">Apparel & Footwear</option>
                        <option value="Gifts & Crafts">Gifts & Handcrafts</option>
                        <option value="Standard Goods">Standard Goods</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Estimated Weight (kg)
                      </label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={bookingForm.weight}
                        onChange={(e) => setBookingForm({ ...bookingForm, weight: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "11px 14px",
                          borderRadius: "10px",
                          border: "1px solid var(--color-border)",
                          fontSize: "14px",
                          outline: "none"
                        }}
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "14px",
                      backgroundColor: "var(--color-bg-main)",
                      borderRadius: "10px",
                      border: "1px solid var(--color-border)"
                    }}
                  >
                    <input
                      type="checkbox"
                      id="fragileCheck"
                      checked={bookingForm.isFragile}
                      onChange={(e) => setBookingForm({ ...bookingForm, isFragile: e.target.checked })}
                      style={{ width: "18px", height: "18px", cursor: "pointer" }}
                    />
                    <label htmlFor="fragileCheck" style={{ fontSize: "14px", fontWeight: "600", color: "var(--color-bg-sidebar)", cursor: "pointer" }}>
                      This package contains fragile or glass items (Extra handling care)
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 2: PICKUP ADDRESS */}
              {bookingStep === 2 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                    2. Pickup Location
                  </h3>
                  <p style={{ margin: "-8px 0 10px", fontSize: "13px", color: "var(--color-text-muted)" }}>
                    Where should our courier pick up the parcel?
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Sender Contact Name *
                      </label>
                      <input
                        type="text"
                        value={bookingForm.senderName}
                        onChange={(e) => setBookingForm({ ...bookingForm, senderName: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Sender Phone Number *
                      </label>
                      <input
                        type="text"
                        value={bookingForm.senderPhone}
                        onChange={(e) => setBookingForm({ ...bookingForm, senderPhone: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                      Street Address / Flat / Building *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Flat 402, Green Glen Layout, Bellandur"
                      value={bookingForm.senderStreet}
                      onChange={(e) => setBookingForm({ ...bookingForm, senderStreet: e.target.value })}
                      style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        City
                      </label>
                      <input
                        type="text"
                        value={bookingForm.senderCity}
                        onChange={(e) => setBookingForm({ ...bookingForm, senderCity: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Postal PIN Code *
                      </label>
                      <input
                        type="text"
                        value={bookingForm.senderPinCode}
                        onChange={(e) => setBookingForm({ ...bookingForm, senderPinCode: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: DELIVERY ADDRESS */}
              {bookingStep === 3 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                        3. Delivery Destination
                      </h3>
                      <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                        Where should this parcel be delivered?
                      </p>
                    </div>

                    {/* Quick Apply from Saved Address */}
                    {savedAddresses.length > 0 && (
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "12px", color: "var(--color-text-muted)", alignSelf: "center" }}>Quick fill:</span>
                        {savedAddresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => handleApplySavedAddress(addr)}
                            style={{
                              padding: "4px 10px",
                              backgroundColor: "var(--color-bg-card-secondary)",
                              color: "var(--color-accent-primary)",
                              borderRadius: "6px",
                              fontSize: "12px",
                              fontWeight: "600",
                              cursor: "pointer",
                              border: "1px solid var(--color-border)"
                            }}
                          >
                            + {addr.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Recipient Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Sneha Sen"
                        value={bookingForm.receiverName}
                        onChange={(e) => setBookingForm({ ...bookingForm, receiverName: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Recipient Phone Number *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. +91 98111 22334"
                        value={bookingForm.receiverPhone}
                        onChange={(e) => setBookingForm({ ...bookingForm, receiverPhone: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                      Delivery Street Address *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 128, 4th Main, 7th Cross, Indiranagar"
                      value={bookingForm.receiverStreet}
                      onChange={(e) => setBookingForm({ ...bookingForm, receiverStreet: e.target.value })}
                      style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        City
                      </label>
                      <input
                        type="text"
                        value={bookingForm.receiverCity}
                        onChange={(e) => setBookingForm({ ...bookingForm, receiverCity: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>
                        Postal PIN Code *
                      </label>
                      <input
                        type="text"
                        placeholder="560038"
                        value={bookingForm.receiverPinCode}
                        onChange={(e) => setBookingForm({ ...bookingForm, receiverPinCode: e.target.value })}
                        style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1px solid var(--color-border)", fontSize: "14px" }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: CHOOSE DELIVERY DATE */}
              {bookingStep === 4 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                    4. Select Delivery Date
                  </h3>
                  <p style={{ margin: "-8px 0 10px", fontSize: "13px", color: "var(--color-text-muted)" }}>
                    Which day would you like this package delivered?
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "12px" }}>
                    {[
                      { label: "Today", dateStr: "Today, Nov 15", sub: "Same Day" },
                      { label: "Tomorrow", dateStr: "Tomorrow, Nov 16", sub: "Most Popular" },
                      { label: "Monday", dateStr: "Mon, Nov 17", sub: "Standard" },
                      { label: "Tuesday", dateStr: "Tue, Nov 18", sub: "Standard" }
                    ].map((d) => {
                      const isSelected = bookingForm.deliveryDate === d.label || bookingForm.deliveryDate === d.dateStr;
                      return (
                        <div
                          key={d.label}
                          onClick={() => setBookingForm({ ...bookingForm, deliveryDate: d.dateStr })}
                          style={{
                            padding: "16px 14px",
                            borderRadius: "12px",
                            border: isSelected ? "2px solid var(--color-accent-primary)" : "1px solid var(--color-border)",
                            backgroundColor: isSelected ? "var(--color-bg-card-secondary)" : "var(--color-text-on-dark)",
                            cursor: "pointer",
                            textAlign: "center",
                            transition: "all 0.15s ease"
                          }}
                        >
                          <div style={{ fontSize: "12px", fontWeight: "700", color: isSelected ? "var(--color-accent-primary)" : "var(--color-text-muted)" }}>
                            {d.sub}
                          </div>
                          <div style={{ fontSize: "16px", fontWeight: "800", color: "var(--color-bg-sidebar)", marginTop: "4px" }}>
                            {d.label}
                          </div>
                          <div style={{ fontSize: "11px", color: "var(--color-text-muted)", marginTop: "2px" }}>{d.dateStr}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 5: SELECT 2-HOUR TIME SLOT */}
              {bookingStep === 5 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                      5. Select a Guaranteed 2-Hour Time Slot
                    </h3>
                    <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                      Our couriers arrive strictly within your chosen 2-hour window. No waiting around all day.
                    </p>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {timeSlots.map((slot) => {
                      const isSelected = bookingForm.slotTime === slot.timeWindow;
                      const isFull = slot.status === "Full" || slot.booked >= slot.capacity;
                      const isDisabled = slot.status === "Disabled";
                      const availableSpots = Math.max(0, slot.capacity - slot.booked);

                      return (
                        <div
                          key={slot.id}
                          onClick={() => {
                            if (!isFull && !isDisabled) {
                              setBookingForm({ ...bookingForm, slotTime: slot.timeWindow });
                            }
                          }}
                          style={{
                            padding: "16px 20px",
                            borderRadius: "14px",
                            border: isSelected
                              ? "2px solid var(--color-accent-primary)"
                              : isFull || isDisabled
                              ? "1px solid var(--color-border)"
                              : "1px solid var(--color-border)",
                            backgroundColor: isSelected
                              ? "var(--color-bg-card-secondary)"
                              : isFull || isDisabled
                              ? "var(--color-bg-main)"
                              : "var(--color-text-on-dark)",
                            cursor: isFull || isDisabled ? "not-allowed" : "pointer",
                            opacity: isFull || isDisabled ? 0.6 : 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            flexWrap: "wrap",
                            gap: "10px",
                            transition: "all 0.15s ease"
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                            <div
                              style={{
                                width: "36px",
                                height: "36px",
                                borderRadius: "50%",
                                backgroundColor: isSelected ? "var(--color-accent-primary)" : "#F1F4F9",
                                color: isSelected ? "var(--color-text-on-dark)" : "var(--color-text-muted)",
                                display: "grid",
                                placeItems: "center"
                              }}
                            >
                              <Clock size={18} />
                            </div>
                            <div>
                              <div style={{ fontSize: "15px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                                {slot.timeWindow}
                              </div>
                              <div style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>
                                {slot.period} Window · {slot.serviceArea}
                              </div>
                            </div>
                          </div>

                          <div style={{ textAlign: "right" }}>
                            {isFull ? (
                              <span style={{ fontSize: "12px", fontWeight: "700", color: "#E69A36", backgroundColor: "#FEF4E8", padding: "4px 8px", borderRadius: "6px" }}>
                                Capacity Full
                              </span>
                            ) : isDisabled ? (
                              <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--color-text-muted)" }}>Unavailable</span>
                            ) : (
                              <div>
                                <span style={{ fontSize: "12px", fontWeight: "700", color: isSelected ? "var(--color-accent-primary)" : "#169B62" }}>
                                  {availableSpots} slots remaining
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 6: REVIEW AND CONFIRM */}
              {bookingStep === 6 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                      6. Review & Confirm Booking
                    </h3>
                    <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                      Please review your booking details before confirming courier dispatch.
                    </p>
                  </div>

                  <div style={{ backgroundColor: "var(--color-bg-main)", borderRadius: "14px", border: "1px solid var(--color-border)", padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", fontSize: "13px" }}>
                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>PICKUP FROM</div>
                        <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{bookingForm.senderName} ({bookingForm.senderPhone})</div>
                        <div style={{ color: "var(--color-text-muted)" }}>{bookingForm.senderStreet}, {bookingForm.senderCity} - {bookingForm.senderPinCode}</div>
                      </div>

                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>DELIVER TO</div>
                        <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{bookingForm.receiverName} ({bookingForm.receiverPhone})</div>
                        <div style={{ color: "var(--color-text-muted)" }}>{bookingForm.receiverStreet}, {bookingForm.receiverCity} - {bookingForm.receiverPinCode}</div>
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", fontSize: "13px" }}>
                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>PACKAGE DESCRIPTION</div>
                        <div style={{ fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{bookingForm.description}</div>
                        <div style={{ color: "var(--color-text-muted)" }}>{bookingForm.weight} kg · {bookingForm.category} {bookingForm.isFragile && "(Fragile)"}</div>
                      </div>

                      <div>
                        <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)" }}>GUARANTEED ARRIVAL SLOT</div>
                        <div style={{ fontWeight: "800", color: "#E69A36", fontSize: "15px" }}>{bookingForm.slotTime}</div>
                        <div style={{ color: "var(--color-text-muted)" }}>{bookingForm.deliveryDate}</div>
                      </div>
                    </div>

                    {/* Pricing summary */}
                    <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "14px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "var(--color-text-muted)", marginBottom: "4px" }}>
                        <span>Base courier fare</span>
                        <span>₹80.00</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "var(--color-text-muted)", marginBottom: "4px" }}>
                        <span>Weight surcharge ({bookingForm.weight} kg)</span>
                        <span>₹40.00</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "var(--color-text-muted)", marginBottom: "8px" }}>
                        <span>Guaranteed 2-hour window guarantee</span>
                        <span>₹20.00</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", fontWeight: "800", color: "var(--color-bg-sidebar)", borderTop: "1px dashed var(--color-border)", paddingTop: "8px" }}>
                        <span>Total Fare</span>
                        <span>₹140.00</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Wizard Action Buttons */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "28px", borderTop: "1px solid var(--color-border)", paddingTop: "18px" }}>
                {bookingStep > 1 ? (
                  <button
                    onClick={() => setBookingStep((prev) => Math.max(1, prev - 1))}
                    className="swiftslot-btn-secondary"
                  >
                    <ArrowLeft size={16} /> Previous Step
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveTab("overview")}
                    className="swiftslot-btn-secondary"
                  >
                    Cancel
                  </button>
                )}

                {bookingStep < 6 ? (
                  <button
                    onClick={handleNextBookingStep}
                    className="swiftslot-btn-primary"
                  >
                    Continue to Step {bookingStep + 1} <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    onClick={handleConfirmBooking}
                    disabled={isSubmittingBooking}
                    className="swiftslot-btn-primary"
                    style={{ backgroundColor: "#169B62" }}
                  >
                    <CheckCircle2 size={16} /> {isSubmittingBooking ? "Confirming..." : "Confirm & Book Delivery"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: TRACK A PARCEL ==================== */}
      {activeTab === "track_parcel" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "800px", margin: "0 auto" }}>
          {/* Lookup Input Bar */}
          <div className="swiftslot-card">
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Track Your Package
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "var(--color-text-muted)" }}>
              Enter any SwiftSlot tracking ID to view live milestone history and delivery estimates.
            </p>

            <form onSubmit={handleTrackSearch} style={{ display: "flex", gap: "10px" }}>
              <div style={{ position: "relative", flex: 1 }}>
                <Search size={18} color="var(--color-text-muted)" style={{ position: "absolute", left: "14px", top: "12px" }} />
                <input
                  type="text"
                  placeholder="e.g. SWIFT-8921, SWIFT-7419..."
                  value={trackingSearchInput}
                  onChange={(e) => setTrackingSearchInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 14px 11px 42px",
                    borderRadius: "10px",
                    border: "1px solid var(--color-border)",
                    fontSize: "14px",
                    outline: "none"
                  }}
                />
              </div>

              <button type="submit" className="swiftslot-btn-primary">
                Search
              </button>
            </form>

            {trackingError && (
              <div style={{ marginTop: "10px", fontSize: "13px", color: "#D9534F", display: "flex", alignItems: "center", gap: "6px" }}>
                <AlertCircle size={14} /> {trackingError}
              </div>
            )}
          </div>

          {/* Searched Delivery Results */}
          {searchedDelivery && (
            <div className="swiftslot-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", borderBottom: "1px solid var(--color-border)", paddingBottom: "16px", marginBottom: "20px" }}>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>TRACKING ID</div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "var(--color-accent-primary)", fontFamily: "monospace" }}>
                    {searchedDelivery.trackingId}
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase" }}>STATUS</div>
                  <StatusBadge status={searchedDelivery.status} />
                </div>
              </div>

              {/* Delivery ETA Summary */}
              <div
                style={{
                  backgroundColor: "var(--color-bg-main)",
                  borderRadius: "12px",
                  padding: "16px 20px",
                  marginBottom: "24px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "14px"
                }}
              >
                <div>
                  <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Time Slot Window:</span>
                  <div style={{ fontSize: "15px", fontWeight: "700", color: "#E69A36", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={15} /> {searchedDelivery.slotTime}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Recipient:</span>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>
                    {searchedDelivery.receiver?.name}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: "12px", color: "var(--color-text-muted)" }}>Assigned Courier:</span>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>
                    {searchedDelivery.agentName || "Assigned by Depot"}
                  </div>
                </div>
              </div>

              {/* Clean Milestones Timeline */}
              <div style={{ padding: "0 4px" }}>
                <h4 style={{ margin: "0 0 16px", fontSize: "15px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>
                  Milestone Progress Timeline
                </h4>
                <TrackingTimeline timeline={searchedDelivery.timeline} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 5: SAVED ADDRESSES ==================== */}
      {activeTab === "saved_addresses" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "800px", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
                Saved Addresses ({savedAddresses.length})
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "13px", color: "var(--color-text-muted)" }}>
                Manage frequent pickup and delivery destinations for 1-click booking
              </p>
            </div>

            <button
              onClick={() => setAddAddressModalOpen(true)}
              className="swiftslot-btn-primary"
            >
              <Plus size={16} /> Add New Address
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {savedAddresses.map((addr) => (
              <div
                key={addr.id}
                style={{
                  backgroundColor: "var(--color-text-on-dark)",
                  borderRadius: "14px",
                  border: "1px solid var(--color-border)",
                  padding: "18px 22px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  boxShadow: "0 2px 6px rgba(20, 36, 58, 0.03)"
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span style={{ fontSize: "15px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>{addr.label}</span>
                    {addr.isDefault && (
                      <span style={{ fontSize: "11px", fontWeight: "700", color: "#169B62", backgroundColor: "#E8F8F0", padding: "2px 8px", borderRadius: "9999px" }}>
                        Default Address
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "14px", color: "var(--color-bg-sidebar)", fontWeight: "600" }}>{addr.recipientName} ({addr.phone})</div>
                  <div style={{ fontSize: "13px", color: "var(--color-text-muted)", marginTop: "2px" }}>
                    {addr.street}, {addr.city} - {addr.pinCode}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={() => handleDeleteAddress(addr.id)}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      border: "1px solid var(--color-border)",
                      color: "#D9534F",
                      backgroundColor: "transparent",
                      cursor: "pointer"
                    }}
                    title="Delete address"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 6: HELP & SUPPORT ==================== */}
      {activeTab === "support" && (
        <div style={{ maxWidth: "800px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="swiftslot-card">
            <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: "800", color: "var(--color-bg-sidebar)" }}>
              Frequently Asked Questions
            </h3>
            <p style={{ margin: "0 0 20px", fontSize: "13px", color: "var(--color-text-muted)" }}>
              Quick answers about our smart 2-hour time-slot courier system
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {[
                {
                  q: "How does the guaranteed 2-hour delivery slot work?",
                  a: "When you book a package, you pick an arrival window (e.g. 10:00 AM – 12:00 PM). Our dispatchers restrict route batches to ensure the courier arrives specifically within those 120 minutes."
                },
                {
                  q: "Can I reschedule my delivery time slot?",
                  a: "Yes. If your package is still in 'Accepted' or 'Picked Up' status, you can choose another open time slot at zero penalty fee."
                },
                {
                  q: "What happens if I'm not home during the delivery window?",
                  a: "The courier will call you before arrival. If you are unreachable, the package is safely returned to the local depot and an automatic reschedule is prompted."
                },
                {
                  q: "How is recipient handover verified?",
                  a: "Each delivery can be confirmed using a 4-digit recipient OTP or signature note to guarantee that your parcel reaches the right person."
                }
              ].map((faq, idx) => (
                <div key={idx} style={{ padding: "16px", backgroundColor: "var(--color-bg-main)", borderRadius: "12px", border: "1px solid var(--color-border)" }}>
                  <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--color-bg-sidebar)", marginBottom: "6px" }}>{faq.q}</div>
                  <div style={{ fontSize: "13px", color: "var(--color-text-muted)", lineHeight: "1.5" }}>{faq.a}</div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              backgroundColor: "var(--color-bg-sidebar)",
              borderRadius: "16px",
              padding: "24px",
              color: "var(--color-text-on-dark)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "14px"
            }}
          >
            <div>
              <div style={{ fontSize: "16px", fontWeight: "700" }}>Still have questions?</div>
              <div style={{ fontSize: "13px", color: "var(--color-text-muted)" }}>Reach out directly to our live operations team.</div>
            </div>
            <a
              href="mailto:support@swiftslot.io"
              className="swiftslot-btn-primary"
              style={{ backgroundColor: "var(--color-accent-primary)", padding: "10px 18px", fontSize: "13px" }}
            >
              Email Support Team
            </a>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      <Modal
        isOpen={Boolean(detailModalDelivery)}
        onClose={() => setDetailModalDelivery(null)}
        title={`Shipment Details: ${detailModalDelivery?.trackingId || ""}`}
      >
        {detailModalDelivery && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)", paddingBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>CURRENT STATUS</div>
                <StatusBadge status={detailModalDelivery.status} />
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>TIME SLOT</div>
                <div style={{ fontWeight: "700", color: "#E69A36" }}>{detailModalDelivery.slotTime}</div>
              </div>
            </div>

            <div style={{ fontSize: "13px", lineHeight: "1.6" }}>
              <div><strong>Description:</strong> {detailModalDelivery.packageDetails?.description}</div>
              <div><strong>Weight:</strong> {detailModalDelivery.packageDetails?.weight}</div>
              <div><strong>Pickup:</strong> {detailModalDelivery.sender?.street}, {detailModalDelivery.sender?.city}</div>
              <div><strong>Destination:</strong> {detailModalDelivery.receiver?.street}, {detailModalDelivery.receiver?.city}</div>
              <div><strong>Courier:</strong> {detailModalDelivery.agentName} ({detailModalDelivery.agentPhone})</div>
            </div>

            <div style={{ marginTop: "12px", borderTop: "1px solid var(--color-border)", paddingTop: "14px" }}>
              <h5 style={{ margin: "0 0 10px", fontSize: "13px", fontWeight: "700", color: "var(--color-bg-sidebar)" }}>Milestones</h5>
              <TrackingTimeline timeline={detailModalDelivery.timeline} />
            </div>
          </div>
        )}
      </Modal>

      {/* ADD ADDRESS MODAL */}
      <Modal
        isOpen={addAddressModalOpen}
        onClose={() => setAddAddressModalOpen(false)}
        title="Add Saved Destination Address"
      >
        <form onSubmit={handleCreateAddress} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
              Address Label (e.g. Home, Work, Studio)
            </label>
            <input
              type="text"
              required
              value={newAddressForm.label}
              onChange={(e) => setNewAddressForm({ ...newAddressForm, label: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
              Street Address
            </label>
            <input
              type="text"
              required
              placeholder="Building, street, layout"
              value={newAddressForm.street}
              onChange={(e) => setNewAddressForm({ ...newAddressForm, street: e.target.value })}
              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
                City
              </label>
              <input
                type="text"
                value={newAddressForm.city}
                onChange={(e) => setNewAddressForm({ ...newAddressForm, city: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "var(--color-bg-sidebar)", marginBottom: "4px" }}>
                PIN Code
              </label>
              <input
                type="text"
                required
                value={newAddressForm.pinCode}
                onChange={(e) => setNewAddressForm({ ...newAddressForm, pinCode: e.target.value })}
                style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid var(--color-border)", fontSize: "14px" }}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
            <button
              type="button"
              onClick={() => setAddAddressModalOpen(false)}
              className="swiftslot-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="swiftslot-btn-primary"
            >
              Save Address
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
