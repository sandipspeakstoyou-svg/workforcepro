"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api";
import type { User } from "./types";

interface AuthState {
  user: User | null;
  loading: boolean;
  requiresCheckin: boolean;
  setRequiresCheckin: (v: boolean) => void;
  refresh: () => Promise<void>;
  loginWithToken: (token: string, user: User, requiresCheckin: boolean) => void;
  logout: () => Promise<void>;
  can: (permission: string) => boolean;
  hasFeature: (feature: string) => boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [requiresCheckin, setRequiresCheckin] = useState(false);

  const refresh = async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.data.user);
      setRequiresCheckin(Boolean(data.data.requires_checkin));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginWithToken = (token: string, u: User, rc: boolean) => {
    setToken(token);
    setUser(u);
    setRequiresCheckin(rc);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    clearToken();
    setUser(null);
    window.location.href = "/admin/login";
  };

  const can = (permission: string) => {
    if (!user) return false;
    if (user.role === "super_admin" || user.role === "company_admin") return true;
    return user.permissions?.includes(permission) ?? false;
  };

  const hasFeature = (feature: string) => {
    return Boolean(user?.subscription?.features?.[feature as keyof typeof user.subscription.features]);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, requiresCheckin, setRequiresCheckin, refresh, loginWithToken, logout, can, hasFeature }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
