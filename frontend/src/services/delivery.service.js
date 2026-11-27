/**
 * SwiftSlot — Delivery, Slot & Address Management Service
 * Manages all platform operational data with localStorage persistence
 */

import { getStored, setStored, STORAGE_KEYS } from "./api";
import {
  INITIAL_DELIVERIES,
  INITIAL_TIME_SLOTS,
  INITIAL_SAVED_ADDRESSES,
  INITIAL_CUSTOMERS,
  INITIAL_AGENTS
} from "../data/mockData";

export const deliveryService = {
  // ===================== DELIVERIES =====================

  async getAllDeliveries() {
    return getStored(STORAGE_KEYS.DELIVERIES, INITIAL_DELIVERIES);
  },

  async getCustomerDeliveries(customerId) {
    const list = getStored(STORAGE_KEYS.DELIVERIES, INITIAL_DELIVERIES);
    // Return all customer deliveries or fallback to demo customer
    return list.filter((d) => d.customerId === customerId || d.customerId === "user_cust_01");
  },

  async getAgentDeliveries(agentId) {
    const list = getStored(STORAGE_KEYS.DELIVERIES, INITIAL_DELIVERIES);
    return list.filter((d) => d.agentId === agentId || d.agentId === "user_agent_01");
  },

  async getDeliveryByTrackingId(trackingId) {
    if (!trackingId) return null;
    const cleanId = trackingId.trim().toUpperCase();
    const list = getStored(STORAGE_KEYS.DELIVERIES, INITIAL_DELIVERIES);
    return list.find((d) => d.trackingId.toUpperCase() === cleanId || d.id === trackingId) || null;
  },

  /**
   * Book a new delivery (Section 5.A 6-Step Flow)
   */
  async createDelivery({
    customerId,
    customerName,
    customerPhone,
    sender,
    receiver,
    packageDetails,
    deliveryDate,
    slotTime,
    price = 140
  }) {
    const list = getStored(STORAGE_KEYS.DELIVERIES, INITIAL_DELIVERIES);
    const slots = getStored(STORAGE_KEYS.TIME_SLOTS, INITIAL_TIME_SLOTS);

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newTrackingId = `SWIFT-${randomNum}`;
    const newId = `del_${Date.now()}`;

    const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const todayDate = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    const newDelivery = {
      id: newId,
      trackingId: newTrackingId,
      customerId: customerId || "user_cust_01",
      customerName: customerName || "Parijat Chakraborty",
      customerPhone: customerPhone || sender?.phone || "+91 98765 43210",
      agentId: "user_agent_01",
      agentName: "Rajesh Kumar",
      agentPhone: "+91 98450 12345",
      sender: {
        name: sender?.name || customerName,
        phone: sender?.phone || customerPhone,
        street: sender?.street,
        city: sender?.city || "Bangalore",
        pinCode: sender?.pinCode || "560103"
      },
      receiver: {
        name: receiver?.name,
        phone: receiver?.phone,
        street: receiver?.street,
        city: receiver?.city || "Bangalore",
        pinCode: receiver?.pinCode || "560038"
      },
      packageDetails: {
        description: packageDetails?.description || "General Parcel",
        weight: packageDetails?.weight ? `${packageDetails.weight} kg` : "1.0 kg",
        category: packageDetails?.category || "Standard",
        isFragile: Boolean(packageDetails?.isFragile)
      },
      deliveryDate: deliveryDate || "Tomorrow",
      slotTime: slotTime || "10:00 AM – 12:00 PM",
      status: "ORDER_PLACED", // State: ORDER_PLACED -> ACCEPTED -> PICKED_UP -> IN_TRANSIT -> OUT_FOR_DELIVERY -> DELIVERED / ISSUE
      price: Number(price) || 140,
      createdAt: `${todayDate} · ${nowStr}`,
      timeline: [
        {
          step: "Order Booked",
          time: nowStr,
          status: "COMPLETED",
          desc: `Booked for ${deliveryDate} in ${slotTime} slot`
        },
        {
          step: "Assigned to Courier",
          time: "Assigned",
          status: "CURRENT",
          desc: "Assigned to courier Rajesh Kumar"
        },
        {
          step: "Picked Up",
          time: "Pending",
          status: "PENDING",
          desc: "Courier scheduled to pick up from sender address"
        },
        {
          step: "In Transit",
          time: "Pending",
          status: "PENDING",
          desc: "Package sorted at regional hub"
        },
        {
          step: "Out for Delivery",
          time: "Pending",
          status: "PENDING",
          desc: `Courier will deliver strictly within ${slotTime}`
        },
        {
          step: "Delivered",
          time: "Pending",
          status: "PENDING",
          desc: "Doorstep handover with verification"
        }
      ]
    };

    // Increment slot capacity booked count
    const updatedSlots = slots.map((s) => {
      if (s.timeWindow === slotTime) {
        const newBooked = Math.min(s.capacity, s.booked + 1);
        return {
          ...s,
          booked: newBooked,
          status: newBooked >= s.capacity ? "Full" : "Active"
        };
      }
      return s;
    });

    setStored(STORAGE_KEYS.TIME_SLOTS, updatedSlots);
    setStored(STORAGE_KEYS.DELIVERIES, [newDelivery, ...list]);

    return newDelivery;
  },

  /**
   * Delivery Agent / Admin Status Transitions (Section 5.B Actions)
   */
  async updateDeliveryStatus(deliveryId, newStatus, details = {}) {
    const list = getStored(STORAGE_KEYS.DELIVERIES, INITIAL_DELIVERIES);
    const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const updated = list.map((item) => {
      if (item.id === deliveryId || item.trackingId === deliveryId) {
        let updatedTimeline = item.timeline.map((t) => ({ ...t }));

        if (newStatus === "ACCEPTED") {
          updatedTimeline = updatedTimeline.map((t) => {
            if (t.step === "Assigned to Courier") return { ...t, time: nowStr, status: "COMPLETED", desc: `Accepted by courier ${item.agentName}` };
            if (t.step === "Picked Up") return { ...t, status: "CURRENT" };
            return t;
          });
        } else if (newStatus === "PICKED_UP") {
          updatedTimeline = updatedTimeline.map((t) => {
            if (t.step === "Assigned to Courier") return { ...t, status: "COMPLETED" };
            if (t.step === "Picked Up") return { ...t, time: nowStr, status: "COMPLETED", desc: "Scanned and picked up from sender" };
            if (t.step === "In Transit") return { ...t, status: "CURRENT" };
            return t;
          });
        } else if (newStatus === "IN_TRANSIT") {
          updatedTimeline = updatedTimeline.map((t) => {
            if (t.step === "Picked Up") return { ...t, status: "COMPLETED" };
            if (t.step === "In Transit") return { ...t, time: nowStr, status: "COMPLETED", desc: "Package processed at distribution center" };
            if (t.step === "Out for Delivery") return { ...t, status: "CURRENT" };
            return t;
          });
        } else if (newStatus === "OUT_FOR_DELIVERY") {
          updatedTimeline = updatedTimeline.map((t) => {
            if (t.step === "In Transit") return { ...t, status: "COMPLETED" };
            if (t.step === "Out for Delivery") return { ...t, time: nowStr, status: "COMPLETED", desc: `Courier en route in slot ${item.slotTime}` };
            if (t.step === "Delivered") return { ...t, status: "CURRENT" };
            return t;
          });
        } else if (newStatus === "DELIVERED") {
          updatedTimeline = updatedTimeline.map((t) => {
            if (t.step === "Out for Delivery") return { ...t, status: "COMPLETED" };
            if (t.step === "Delivered") return { ...t, time: nowStr, status: "COMPLETED", desc: details.note || "Handed over safely to recipient" };
            return { ...t, status: "COMPLETED" };
          });
        } else if (newStatus === "ISSUE") {
          updatedTimeline.push({
            step: "Delivery Issue",
            time: nowStr,
            status: "FAILED",
            desc: details.failureReason || "Attempt unsuccessful. Rescheduling initiated."
          });
        }

        return {
          ...item,
          status: newStatus,
          deliveryProof: newStatus === "DELIVERED" ? (details.note || "Delivered and verified") : item.deliveryProof,
          failureReason: newStatus === "ISSUE" ? details.failureReason : item.failureReason,
          timeline: updatedTimeline
        };
      }
      return item;
    });

    setStored(STORAGE_KEYS.DELIVERIES, updated);
    return updated.find((d) => d.id === deliveryId || d.trackingId === deliveryId);
  },

  // ===================== TIME SLOTS =====================

  async getTimeSlots() {
    return getStored(STORAGE_KEYS.TIME_SLOTS, INITIAL_TIME_SLOTS);
  },

  async createTimeSlot({ period, timeWindow, capacity, serviceArea }) {
    const slots = getStored(STORAGE_KEYS.TIME_SLOTS, INITIAL_TIME_SLOTS);
    const newSlot = {
      id: `slot_${Date.now()}`,
      period: period || "Morning",
      timeWindow: timeWindow || "09:00 AM – 11:00 AM",
      capacity: Number(capacity) || 10,
      booked: 0,
      status: "Active",
      serviceArea: serviceArea || "Central Bangalore"
    };

    const updated = [...slots, newSlot];
    setStored(STORAGE_KEYS.TIME_SLOTS, updated);
    return newSlot;
  },

  async updateTimeSlot(slotId, updates) {
    const slots = getStored(STORAGE_KEYS.TIME_SLOTS, INITIAL_TIME_SLOTS);
    const updated = slots.map((s) => (s.id === slotId ? { ...s, ...updates } : s));
    setStored(STORAGE_KEYS.TIME_SLOTS, updated);
    return updated.find((s) => s.id === slotId);
  },

  async toggleTimeSlotStatus(slotId) {
    const slots = getStored(STORAGE_KEYS.TIME_SLOTS, INITIAL_TIME_SLOTS);
    const updated = slots.map((s) => {
      if (s.id === slotId) {
        const nextStatus = s.status === "Disabled" ? (s.booked >= s.capacity ? "Full" : "Active") : "Disabled";
        return { ...s, status: nextStatus };
      }
      return s;
    });
    setStored(STORAGE_KEYS.TIME_SLOTS, updated);
    return updated.find((s) => s.id === slotId);
  },

  // ===================== SAVED ADDRESSES =====================

  async getSavedAddresses(customerId) {
    const addresses = getStored(STORAGE_KEYS.SAVED_ADDRESSES, INITIAL_SAVED_ADDRESSES);
    return addresses.filter((a) => a.customerId === customerId || a.customerId === "user_cust_01");
  },

  async addSavedAddress(customerId, addressData) {
    const addresses = getStored(STORAGE_KEYS.SAVED_ADDRESSES, INITIAL_SAVED_ADDRESSES);
    const newAddr = {
      id: `addr_${Date.now()}`,
      customerId: customerId || "user_cust_01",
      label: addressData.label || "Address",
      isDefault: Boolean(addressData.isDefault),
      recipientName: addressData.recipientName || "Parijat Chakraborty",
      phone: addressData.phone || "+91 98765 43210",
      street: addressData.street,
      city: addressData.city || "Bangalore",
      state: addressData.state || "Karnataka",
      pinCode: addressData.pinCode || "560103",
      landmark: addressData.landmark || ""
    };

    let updated = [newAddr, ...addresses];
    if (newAddr.isDefault) {
      updated = updated.map((a) => (a.id === newAddr.id ? a : { ...a, isDefault: false }));
    }

    setStored(STORAGE_KEYS.SAVED_ADDRESSES, updated);
    return newAddr;
  },

  async deleteSavedAddress(customerId, addressId) {
    const addresses = getStored(STORAGE_KEYS.SAVED_ADDRESSES, INITIAL_SAVED_ADDRESSES);
    const updated = addresses.filter((a) => a.id !== addressId);
    setStored(STORAGE_KEYS.SAVED_ADDRESSES, updated);
    return true;
  },

  // ===================== ADMIN DIRECTORY =====================

  async getCustomers() {
    return getStored(STORAGE_KEYS.CUSTOMERS, INITIAL_CUSTOMERS);
  },

  async getAgents() {
    return getStored(STORAGE_KEYS.AGENTS, INITIAL_AGENTS);
  }
};
