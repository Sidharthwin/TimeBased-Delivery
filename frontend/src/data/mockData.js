/**
 * SwiftSlot — Smart Time-Slot Delivery Platform
 * Centralized Mock Database & Initial Seed Data
 * Tagline: "Your delivery. Your time. Your choice."
 */

export const DEMO_USERS = [
  {
    id: "user_cust_01",
    name: "Parijat Chakraborty",
    email: "parijat@swiftslot.io",
    password: "password123",
    role: "CUSTOMER",
    phone: "+91 98765 43210",
    avatar: "PC",
    city: "Bangalore",
    joinedDate: "Jan 2026"
  },
  {
    id: "user_agent_01",
    name: "Rajesh Kumar",
    email: "rajesh.courier@swiftslot.io",
    password: "courier2026",
    role: "AGENT",
    phone: "+91 98450 12345",
    avatar: "RK",
    vehicle: "Hero Electric Cargo Bike (KA-03-EB-4120)",
    zone: "Bangalore East & Central (560001 - 560103)",
    rating: 4.9,
    completedToday: 5,
    joinedDate: "Nov 2025"
  },
  {
    id: "user_admin_01",
    name: "Sarah Jenkins",
    email: "admin.ops@swiftslot.io",
    password: "adminpass99",
    role: "ADMIN",
    phone: "+91 99000 88776",
    avatar: "SJ",
    title: "Operations Director",
    joinedDate: "Sep 2025"
  }
];

export const INITIAL_SAVED_ADDRESSES = [
  {
    id: "addr_01",
    customerId: "user_cust_01",
    label: "Home",
    isDefault: true,
    recipientName: "Parijat Chakraborty",
    phone: "+91 98765 43210",
    street: "Flat 402, Green Glen Layout, Bellandur",
    city: "Bangalore",
    state: "Karnataka",
    pinCode: "560103",
    landmark: "Behind Sobha Daisy Apartment"
  },
  {
    id: "addr_02",
    customerId: "user_cust_01",
    label: "Office",
    isDefault: false,
    recipientName: "Parijat Chakraborty",
    phone: "+91 98765 43210",
    street: "Indiqube Gamma, 4th Floor, Kadubeesanahalli, Outer Ring Road",
    city: "Bangalore",
    state: "Karnataka",
    pinCode: "560103",
    landmark: "Opposite Prestige Tech Park"
  },
  {
    id: "addr_03",
    customerId: "user_cust_01",
    label: "Parents' Home",
    isDefault: false,
    recipientName: "Sneha Sen",
    phone: "+91 98111 22334",
    street: "128, 4th Main, 7th Cross, Indiranagar",
    city: "Bangalore",
    state: "Karnataka",
    pinCode: "560038",
    landmark: "Near Defense Colony Playground"
  }
];

export const INITIAL_TIME_SLOTS = [
  {
    id: "slot_01",
    period: "Morning",
    timeWindow: "08:00 AM – 10:00 AM",
    capacity: 10,
    booked: 7,
    status: "Active",
    serviceArea: "Central Bangalore (560001 - 560038)"
  },
  {
    id: "slot_02",
    period: "Morning",
    timeWindow: "10:00 AM – 12:00 PM",
    capacity: 12,
    booked: 12,
    status: "Full",
    serviceArea: "Central Bangalore (560001 - 560038)"
  },
  {
    id: "slot_03",
    period: "Afternoon",
    timeWindow: "12:00 PM – 02:00 PM",
    capacity: 10,
    booked: 4,
    status: "Active",
    serviceArea: "South & East Bangalore (560034 - 560103)"
  },
  {
    id: "slot_04",
    period: "Afternoon",
    timeWindow: "02:00 PM – 04:00 PM",
    capacity: 10,
    booked: 8,
    status: "Active",
    serviceArea: "South & East Bangalore (560034 - 560103)"
  },
  {
    id: "slot_05",
    period: "Evening",
    timeWindow: "04:00 PM – 06:00 PM",
    capacity: 12,
    booked: 9,
    status: "Active",
    serviceArea: "All Zones (560001 - 560103)"
  },
  {
    id: "slot_06",
    period: "Evening",
    timeWindow: "06:00 PM – 08:00 PM",
    capacity: 8,
    booked: 3,
    status: "Active",
    serviceArea: "All Zones (560001 - 560103)"
  }
];

export const INITIAL_DELIVERIES = [
  {
    id: "del_01",
    trackingId: "SWIFT-8921",
    customerId: "user_cust_01",
    customerName: "Parijat Chakraborty",
    customerPhone: "+91 98765 43210",
    agentId: "user_agent_01",
    agentName: "Rajesh Kumar",
    agentPhone: "+91 98450 12345",
    sender: {
      name: "Amazon India Fulfillment",
      phone: "+91 80 4000 1122",
      street: "Warehouse 12, Soukya Road, Whitefield",
      city: "Bangalore",
      pinCode: "560067"
    },
    receiver: {
      name: "Parijat Chakraborty",
      phone: "+91 98765 43210",
      street: "Flat 402, Green Glen Layout, Bellandur",
      city: "Bangalore",
      pinCode: "560103"
    },
    packageDetails: {
      description: "Sony Noise Cancelling Wireless Headphones",
      weight: "0.8 kg",
      category: "Electronics",
      isFragile: true
    },
    deliveryDate: "Today, Nov 15",
    slotTime: "02:00 PM – 04:00 PM",
    status: "OUT_FOR_DELIVERY", // Status: ORDER_PLACED, ACCEPTED, PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED, ISSUE
    price: 180,
    createdAt: "Nov 15, 2026 · 09:30 AM",
    timeline: [
      {
        step: "Order Booked",
        time: "09:30 AM",
        status: "COMPLETED",
        desc: "Customer selected 02:00 PM – 04:00 PM slot"
      },
      {
        step: "Assigned & Accepted",
        time: "10:15 AM",
        status: "COMPLETED",
        desc: "Assigned to courier Rajesh Kumar"
      },
      {
        step: "Picked Up",
        time: "11:45 AM",
        status: "COMPLETED",
        desc: "Scanned and picked up from Whitefield Distribution Hub"
      },
      {
        step: "In Transit",
        time: "01:10 PM",
        status: "COMPLETED",
        desc: "Arrived at Bellandur Local Delivery Station"
      },
      {
        step: "Out for Delivery",
        time: "02:15 PM",
        status: "CURRENT",
        desc: "Courier Rajesh is en route within your chosen 2-hour window"
      },
      {
        step: "Delivered",
        time: "Estimated 03:20 PM",
        status: "PENDING",
        desc: "Recipient verification and safe doorstep handover"
      }
    ]
  },
  {
    id: "del_02",
    trackingId: "SWIFT-7419",
    customerId: "user_cust_01",
    customerName: "Parijat Chakraborty",
    customerPhone: "+91 98765 43210",
    agentId: "user_agent_01",
    agentName: "Rajesh Kumar",
    agentPhone: "+91 98450 12345",
    sender: {
      name: "Parijat Chakraborty",
      phone: "+91 98765 43210",
      street: "Flat 402, Green Glen Layout, Bellandur",
      city: "Bangalore",
      pinCode: "560103"
    },
    receiver: {
      name: "Sneha Sen",
      phone: "+91 98111 22334",
      street: "128, 4th Main, 7th Cross, Indiranagar",
      city: "Bangalore",
      pinCode: "560038"
    },
    packageDetails: {
      description: "Signed Legal Documents & House Registry Deeds",
      weight: "0.4 kg",
      category: "Documents",
      isFragile: false
    },
    deliveryDate: "Tomorrow, Nov 16",
    slotTime: "10:00 AM – 12:00 PM",
    status: "ACCEPTED",
    price: 120,
    createdAt: "Nov 15, 2026 · 11:20 AM",
    timeline: [
      {
        step: "Order Booked",
        time: "11:20 AM",
        status: "COMPLETED",
        desc: "Scheduled for tomorrow 10:00 AM – 12:00 PM"
      },
      {
        step: "Assigned & Accepted",
        time: "11:45 AM",
        status: "COMPLETED",
        desc: "Courier Rajesh Kumar accepted route schedule"
      },
      {
        step: "Picked Up",
        time: "Pending",
        status: "PENDING",
        desc: "Scheduled pickup tomorrow morning at 09:30 AM"
      },
      {
        step: "In Transit",
        time: "Pending",
        status: "PENDING",
        desc: "Transit to Indiranagar"
      },
      {
        step: "Out for Delivery",
        time: "Pending",
        status: "PENDING",
        desc: "Within 10:00 AM – 12:00 PM window"
      },
      {
        step: "Delivered",
        time: "Pending",
        status: "PENDING",
        desc: "Recipient signature confirmation"
      }
    ]
  },
  {
    id: "del_03",
    trackingId: "SWIFT-6502",
    customerId: "user_cust_02",
    customerName: "Vikram Malhotra",
    customerPhone: "+91 98222 33445",
    agentId: "user_agent_01",
    agentName: "Rajesh Kumar",
    agentPhone: "+91 98450 12345",
    sender: {
      name: "Blue Tokai Coffee Roasters",
      phone: "+91 80 4123 9988",
      street: "80 Feet Road, Koramangala 4th Block",
      city: "Bangalore",
      pinCode: "560034"
    },
    receiver: {
      name: "Vikram Malhotra",
      phone: "+91 98222 33445",
      street: "Villa 14, Palm Meadows, Whitefield",
      city: "Bangalore",
      pinCode: "560066"
    },
    packageDetails: {
      description: "Artisanal Roasted Coffee Beans & French Press",
      weight: "1.2 kg",
      category: "Perishable / Food",
      isFragile: true
    },
    deliveryDate: "Today, Nov 15",
    slotTime: "04:00 PM – 06:00 PM",
    status: "PICKED_UP",
    price: 150,
    createdAt: "Nov 15, 2026 · 08:15 AM",
    timeline: [
      {
        step: "Order Booked",
        time: "08:15 AM",
        status: "COMPLETED",
        desc: "Customer requested evening delivery"
      },
      {
        step: "Assigned & Accepted",
        time: "09:00 AM",
        status: "COMPLETED",
        desc: "Assigned to courier Rajesh Kumar"
      },
      {
        step: "Picked Up",
        time: "10:30 AM",
        status: "CURRENT",
        desc: "Picked up from Koramangala Roastery"
      },
      {
        step: "In Transit",
        time: "Pending",
        status: "PENDING",
        desc: "En route to Whitefield Hub"
      },
      {
        step: "Out for Delivery",
        time: "Pending",
        status: "PENDING",
        desc: "Scheduled for 04:00 PM – 06:00 PM"
      },
      {
        step: "Delivered",
        time: "Pending",
        status: "PENDING",
        desc: "Doorstep delivery confirmation"
      }
    ]
  },
  {
    id: "del_04",
    trackingId: "SWIFT-5120",
    customerId: "user_cust_01",
    customerName: "Parijat Chakraborty",
    customerPhone: "+91 98765 43210",
    agentId: "user_agent_01",
    agentName: "Rajesh Kumar",
    agentPhone: "+91 98450 12345",
    sender: {
      name: "FabIndia Crafts Ltd",
      phone: "+91 80 2553 4400",
      street: "100 Feet Road, Indiranagar",
      city: "Bangalore",
      pinCode: "560038"
    },
    receiver: {
      name: "Parijat Chakraborty",
      phone: "+91 98765 43210",
      street: "Flat 402, Green Glen Layout, Bellandur",
      city: "Bangalore",
      pinCode: "560103"
    },
    packageDetails: {
      description: "Organic Cotton Apparel & Home Decor",
      weight: "1.5 kg",
      category: "Apparel",
      isFragile: false
    },
    deliveryDate: "Yesterday, Nov 14",
    slotTime: "12:00 PM – 02:00 PM",
    status: "DELIVERED",
    price: 160,
    deliveryProof: "Handed over to recipient in person. Verified with OTP 4891.",
    createdAt: "Nov 14, 2026 · 09:00 AM",
    timeline: [
      { step: "Order Booked", time: "09:00 AM", status: "COMPLETED", desc: "Customer selected 12:00 PM – 02:00 PM slot" },
      { step: "Assigned & Accepted", time: "09:30 AM", status: "COMPLETED", desc: "Assigned to courier Rajesh Kumar" },
      { step: "Picked Up", time: "10:45 AM", status: "COMPLETED", desc: "Collected from Indiranagar store" },
      { step: "In Transit", time: "11:30 AM", status: "COMPLETED", desc: "Moved through Central Hub" },
      { step: "Out for Delivery", time: "12:10 PM", status: "COMPLETED", desc: "On delivery route" },
      { step: "Delivered", time: "01:25 PM", status: "COMPLETED", desc: "Delivered inside 2-hour window. Verified with OTP." }
    ]
  },
  {
    id: "del_05",
    trackingId: "SWIFT-4309",
    customerId: "user_cust_01",
    customerName: "Parijat Chakraborty",
    customerPhone: "+91 98765 43210",
    agentId: "user_agent_02",
    agentName: "Anand Verma",
    agentPhone: "+91 98777 66554",
    sender: {
      name: "Curefit Healthcare Labs",
      phone: "+91 80 4455 1100",
      street: "Sector 2, HSR Layout",
      city: "Bangalore",
      pinCode: "560102"
    },
    receiver: {
      name: "Parijat Chakraborty",
      phone: "+91 98765 43210",
      street: "Flat 402, Green Glen Layout, Bellandur",
      city: "Bangalore",
      pinCode: "560103"
    },
    packageDetails: {
      description: "Annual Diagnostic Health Reports (Confidential)",
      weight: "0.3 kg",
      category: "Documents",
      isFragile: false
    },
    deliveryDate: "Nov 12, 2026",
    slotTime: "08:00 AM – 10:00 AM",
    status: "DELIVERED",
    price: 110,
    deliveryProof: "Delivered to security gate per customer preference.",
    createdAt: "Nov 12, 2026 · 07:00 AM",
    timeline: [
      { step: "Order Booked", time: "07:00 AM", status: "COMPLETED", desc: "Booked for morning arrival" },
      { step: "Assigned & Accepted", time: "07:15 AM", status: "COMPLETED", desc: "Courier Anand assigned" },
      { step: "Picked Up", time: "07:45 AM", status: "COMPLETED", desc: "Picked from HSR diagnostic lab" },
      { step: "In Transit", time: "08:15 AM", status: "COMPLETED", desc: "Transit to Bellandur" },
      { step: "Out for Delivery", time: "08:35 AM", status: "COMPLETED", desc: "En route" },
      { step: "Delivered", time: "09:12 AM", status: "COMPLETED", desc: "Delivered safely at 09:12 AM" }
    ]
  },
  {
    id: "del_06",
    trackingId: "SWIFT-3982",
    customerId: "user_cust_03",
    customerName: "Rohan Deshmukh",
    customerPhone: "+91 98333 44556",
    agentId: "user_agent_01",
    agentName: "Rajesh Kumar",
    agentPhone: "+91 98450 12345",
    sender: {
      name: "Decathlon Sports India",
      phone: "+91 80 6789 0000",
      street: "Sarjapur Main Road, Carmelaram",
      city: "Bangalore",
      pinCode: "560035"
    },
    receiver: {
      name: "Rohan Deshmukh",
      phone: "+91 98333 44556",
      street: "Apartment 102, Silver Spring, Marathahalli",
      city: "Bangalore",
      pinCode: "560037"
    },
    packageDetails: {
      description: "Camping Tent & Trekking Equipment",
      weight: "3.8 kg",
      category: "Sports & Fitness",
      isFragile: false
    },
    deliveryDate: "Nov 14, 2026",
    slotTime: "06:00 PM – 08:00 PM",
    status: "ISSUE",
    price: 240,
    failureReason: "Customer was unavailable at residence. Reschedule requested for weekend.",
    createdAt: "Nov 14, 2026 · 02:00 PM",
    timeline: [
      { step: "Order Booked", time: "02:00 PM", status: "COMPLETED", desc: "Customer booked evening slot" },
      { step: "Assigned & Accepted", time: "03:00 PM", status: "COMPLETED", desc: "Courier Rajesh assigned" },
      { step: "Picked Up", time: "04:30 PM", status: "COMPLETED", desc: "Collected from Sarjapur store" },
      { step: "In Transit", time: "05:45 PM", status: "COMPLETED", desc: "Arrived in Marathahalli zone" },
      { step: "Out for Delivery", time: "06:30 PM", status: "COMPLETED", desc: "Attempted delivery at 07:15 PM" },
      { step: "Delivery Issue", time: "07:25 PM", status: "FAILED", desc: "Customer unavailable at premises. Free reschedule offered." }
    ]
  }
];

export const INITIAL_CUSTOMERS = [
  {
    id: "user_cust_01",
    name: "Parijat Chakraborty",
    email: "parijat@swiftslot.io",
    phone: "+91 98765 43210",
    totalDeliveries: 4,
    activeDeliveries: 2,
    city: "Bangalore",
    status: "Active"
  },
  {
    id: "user_cust_02",
    name: "Vikram Malhotra",
    email: "vikram.m@gmail.com",
    phone: "+91 98222 33445",
    totalDeliveries: 8,
    activeDeliveries: 1,
    city: "Bangalore",
    status: "Active"
  },
  {
    id: "user_cust_03",
    name: "Rohan Deshmukh",
    email: "rohan.d@outlook.com",
    phone: "+91 98333 44556",
    totalDeliveries: 3,
    activeDeliveries: 1,
    city: "Bangalore",
    status: "Active"
  },
  {
    id: "user_cust_04",
    name: "Meera Nair",
    email: "meera.nair@yahoo.co.in",
    phone: "+91 98444 55667",
    totalDeliveries: 12,
    activeDeliveries: 0,
    city: "Bangalore",
    status: "Active"
  }
];

export const INITIAL_AGENTS = [
  {
    id: "user_agent_01",
    name: "Rajesh Kumar",
    email: "rajesh.courier@swiftslot.io",
    phone: "+91 98450 12345",
    vehicle: "Hero Electric Cargo Bike",
    zone: "East Bangalore (Bellandur / Whitefield)",
    rating: 4.9,
    assignedCount: 3,
    completedToday: 5,
    status: "On Duty"
  },
  {
    id: "user_agent_02",
    name: "Anand Verma",
    email: "anand.v@swiftslot.io",
    phone: "+91 98777 66554",
    vehicle: "Ather 450X EV Scooter",
    zone: "Central Bangalore (Indiranagar / MG Road)",
    rating: 4.8,
    assignedCount: 2,
    completedToday: 4,
    status: "On Duty"
  },
  {
    id: "user_agent_03",
    name: "Karthik Pillai",
    email: "karthik.p@swiftslot.io",
    phone: "+91 98888 77665",
    vehicle: "TVS iQube EV Cargo",
    zone: "South Bangalore (Koramangala / HSR)",
    rating: 4.95,
    assignedCount: 0,
    completedToday: 6,
    status: "Break / Off Duty"
  }
];
