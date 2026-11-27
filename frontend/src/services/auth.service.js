/**
 * SwiftSlot — Authentication Service
 * Strict email and password authentication with single-role session enforcement
 */

import { getStored, setStored, STORAGE_KEYS } from "./api";
import { DEMO_USERS } from "../data/mockData";

export const authService = {
  /**
   * Log in user with email and password
   * Strictly enforces ONE role per authenticated session
   */
  async login(email, password) {
    // Artificial small delay for realistic UX feedback
    await new Promise((res) => setTimeout(res, 250));

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    const users = getStored(STORAGE_KEYS.USERS, DEMO_USERS);
    const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!matched) {
      throw new Error("No account found with this email address. Please check your spelling or register.");
    }

    if (matched.password !== cleanPassword) {
      throw new Error("Incorrect password. Please verify your credentials and try again.");
    }

    // Session object with single immutable role
    const sessionUser = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      role: matched.role, // "CUSTOMER" | "AGENT" | "ADMIN"
      phone: matched.phone || "+91 98765 43210",
      avatar: matched.avatar || matched.name.charAt(0),
      city: matched.city || "Bangalore",
      vehicle: matched.vehicle || null,
      zone: matched.zone || null,
      rating: matched.rating || null,
      title: matched.title || null
    };

    setStored(STORAGE_KEYS.CURRENT_SESSION, sessionUser);
    return sessionUser;
  },

  /**
   * Customer Registration
   * Newly registered users always receive the "CUSTOMER" role
   */
  async signup({ name, email, password, phone, city = "Bangalore" }) {
    await new Promise((res) => setTimeout(res, 250));

    const cleanEmail = email.trim().toLowerCase();
    const users = getStored(STORAGE_KEYS.USERS, DEMO_USERS);

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error("An account with this email address already exists. Please log in.");
    }

    const newUser = {
      id: `user_cust_${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      password: password.trim(),
      role: "CUSTOMER", // Registration is strictly customer
      phone: phone.trim() || "+91 98765 43210",
      avatar: name.trim().split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase(),
      city,
      joinedDate: "Today"
    };

    const updated = [newUser, ...users];
    setStored(STORAGE_KEYS.USERS, updated);

    // Auto-login newly registered customer
    const sessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      phone: newUser.phone,
      avatar: newUser.avatar,
      city: newUser.city
    };

    setStored(STORAGE_KEYS.CURRENT_SESSION, sessionUser);
    return sessionUser;
  },

  /**
   * Get active session from storage
   */
  async getCurrentUser() {
    try {
      const session = getStored(STORAGE_KEYS.CURRENT_SESSION, null);
      return session;
    } catch {
      return null;
    }
  },

  /**
   * Log out and destroy session
   */
  async logout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
    return true;
  }
};
