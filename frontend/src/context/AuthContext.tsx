import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "../api/auth";
import { getStoredToken, setStoredToken, setUnauthorizedHandler } from "../api/client";
import type { AuthUser, LoginRequest, RegisterRequest, UserResponse } from "../types/api";
import { parseJwtUser } from "../utils/jwt";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<UserResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Provides authentication state derived from the stored JWT.
 * Note: Token persistence uses localStorage for SPA refresh continuity;
 * localStorage does not protect against XSS, and server-side RBAC remains authoritative.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    const existing = getStoredToken();
    if (!existing) return null;
    const parsed = parseJwtUser(existing);
    if (!parsed) {
      setStoredToken(null);
      return null;
    }
    return existing;
  });

  const user = useMemo(() => (token ? parseJwtUser(token) : null), [token]);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (payload: LoginRequest) => {
    const response = await authApi.login(payload);
    const parsed = parseJwtUser(response.access_token);
    if (!parsed) {
      throw new Error("Received invalid authentication token.");
    }
    setStoredToken(response.access_token);
    setToken(response.access_token);
  }, []);

  const register = useCallback(async (payload: RegisterRequest) => {
    return authApi.register(payload);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: user !== null,
      isAdmin: user?.role === "admin",
      login,
      register,
      logout,
    }),
    [user, token, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
