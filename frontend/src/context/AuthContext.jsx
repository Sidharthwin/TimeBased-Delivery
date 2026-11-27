import React, { createContext, useContext, useState, useEffect } from "react";
import { authService } from "../services/auth.service";
import { seedStore } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize store and read existing session
  useEffect(() => {
    seedStore();
    authService.getCurrentUser().then((currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
  }, []);

  /**
   * Log in user using email and password
   * Resulting session is strictly locked to this user's single role
   */
  const login = async (email, password) => {
    setLoading(true);
    try {
      const loggedUser = await authService.login(email, password);
      setUser(loggedUser);
      setLoading(false);
      return loggedUser;
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  /**
   * Register new customer account
   */
  const signup = async (signupData) => {
    setLoading(true);
    try {
      const newUser = await authService.signup(signupData);
      setUser(newUser);
      setLoading(false);
      return newUser;
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  /**
   * End session and clear stored tokens
   */
  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const role = user?.role || null;

  const value = {
    user,
    role,
    isAuthenticated: Boolean(user),
    isCustomer: role === "CUSTOMER",
    isAgent: role === "AGENT",
    isAdmin: role === "ADMIN",
    loading,
    login,
    signup,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
