import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi, onUnauthorized } from "../services/api";
import {
  clearSession as clearStoredSession,
  getStoredUser,
  getToken,
  saveSession,
  updateStoredUser,
} from "../services/session";
import { getAppRole, getHomePath } from "./roles";
import { AuthContext } from "./useAuth";

// /auth/me returns the decoded JWT ({ userId, role, agencyId, agencyRole }),
// so merge it with the profile saved at login (name, email).
function mergeTokenPayload(storedUser, payload) {
  return {
    ...storedUser,
    id: payload.userId,
    role: payload.role,
    agency: payload.agencyId ? { id: payload.agencyId, role: payload.agencyRole } : null,
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()));

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  const startSession = useCallback((data, persist) => {
    saveSession(data.token, data.user, { persist });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  // Any 401 on an authenticated request ends the session.
  useEffect(() => onUnauthorized(logout), [logout]);

  // Restore and verify the saved session once on page load.
  useEffect(() => {
    if (!getToken()) return;

    let cancelled = false;
    authApi
      .me()
      .then((data) => {
        if (cancelled) return;
        const restored = mergeTokenPayload(getStoredUser(), data.user);
        updateStoredUser(restored);
        setUser(restored);
      })
      .catch((error) => {
        // 401 is already handled by onUnauthorized. If the server is simply
        // unreachable, keep the stored session rather than logging out.
        if (!cancelled && error.status !== 0) logout();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [logout]);

  const login = useCallback(
    async ({ email, password, remember = true }) => {
      const data = await authApi.login({ email, password });
      return startSession(data, remember);
    },
    [startSession]
  );

  const loginWithGoogle = useCallback(
    async (credential, { remember = true } = {}) => {
      const data = await authApi.google(credential);
      return startSession(data, remember);
    },
    [startSession]
  );

  // The register endpoint does not return a token, so log in straight after.
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password });
      return login({ email, password, remember: true });
    },
    [login]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isLoading,
      appRole: getAppRole(user),
      homePath: getHomePath(user),
      login,
      loginWithGoogle,
      register,
      logout,
    }),
    [user, token, isLoading, login, loginWithGoogle, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
