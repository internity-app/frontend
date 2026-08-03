"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from "react";
import { User } from "@/types";
import { api, ensureTokenRefreshed } from "@/lib/api";
import { clearAccessToken, getAccessToken } from "@/lib/authToken";
import { setUserScope, resolveScopeFromUser } from "@/lib/userScope";
import { useAuthStore } from "@/stores/useAuthStore";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (roleName: string) => boolean;
  hasRoleType: (roleType: string) => boolean;
  refreshProfile: () => Promise<void>;
}

interface RoleEntry {
  roleType: string;
  permissionCodes: string[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Extract role name from user.roles entry (supports both string and object) */
function getRoleName(r: unknown): string {
  if (typeof r === "string") return r;
  if (r && typeof r === "object" && "name" in (r as Record<string, unknown>)) {
    return (r as Record<string, string>).name;
  }
  return "";
}

/** Extract all role names from user.roles */
function getUserRoleNames(roles: unknown[]): string[] {
  return roles.map(getRoleName).filter(Boolean);
}

const RESTRICTED_ROLES = new Set(["siswa", "orang tua"]);

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sync user state with Zustand Auth Store
  useEffect(() => {
    useAuthStore.getState().setUser(user);
  }, [user]);

  // Cache: role-name -> { roleType, permissionCodes[] }
  // Populated once per login session from GET /v1/system/roles
  const roleMapRef = useRef<Map<string, RoleEntry> | null>(null);

  // ---------- Load role map (lazy, cached) ----------

  const ensureRoleMap = async (): Promise<Map<string, RoleEntry>> => {
    if (roleMapRef.current) return roleMapRef.current;

    try {
      const token = getAccessToken();
      if (!token) return new Map();
      const res = await api.get("/v1/system/roles");
      const roles: any[] = res.data?.data || res.data || [];

      const map = new Map<string, RoleEntry>();
      for (const role of roles) {
        const codes: string[] = (role.permissions || []).map((p: any) => p.code).filter(Boolean);
        map.set(role.name.toLowerCase(), { roleType: role.role_type, permissionCodes: codes });
      }

      roleMapRef.current = map;
      return map;
    } catch {
      const emptyMap = new Map<string, RoleEntry>();
      roleMapRef.current = emptyMap;
      return emptyMap;
    }
  };

  // ---------- Resolve permissions from role names ----------

  const resolvePermissions = (roleNames: string[], map: Map<string, RoleEntry>): string[] => {
    const codes = new Set<string>();
    for (const name of roleNames) {
      const entry = map.get(name.toLowerCase());
      if (entry) {
        for (const code of entry.permissionCodes) codes.add(code);
      }
    }
    return [...codes];
  };

  // ---------- Initial Auth Bootstrap ----------

  useEffect(() => {
    let cancelled = false;

    async function bootstrapAuth() {
      // Don't fire session queries or refresh calls if on public auth pages
      if (typeof window !== "undefined") {
        const path = window.location.pathname;
        if (path === "/login" || path === "/forgot-password" || path === "/reset-password") {
          setIsLoading(false);
          return;
        }
      }

      try {
        // Silent Token Restoration: If in-memory token is empty (e.g. on hard refresh),
        // restore token via refresh cookie first to avoid initial 401 noise.
        if (!getAccessToken()) {
          await ensureTokenRefreshed();
        }

        const userRes = await api.get("/v1/user");

        if (cancelled) return;
        const userData = userRes.data as User;
        const roleNames = getUserRoleNames(userData.roles as unknown[]);

        // Block restricted mobile-only roles
        if (roleNames.some((n) => RESTRICTED_ROLES.has(n.toLowerCase()))) {
          await api.post("/v1/auth/logout").catch(() => {});
          setUser(null);
          clearAccessToken();
        } else {
          const map = await ensureRoleMap();
          if (!Array.isArray(userData.permissions)) {
            userData.permissions = resolvePermissions(roleNames, map);
          }
          const scope = await resolveScopeFromUser(userData);
          setUserScope(scope);
          setUser(userData);
        }
      } catch {
        if (cancelled) return;
        setUserScope(null);
        setUser(null);
        clearAccessToken();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    bootstrapAuth();
    return () => { cancelled = true; };
  }, []);

  // ---------- Tab Visibility Restoration (Background Tab Focus Sync) ----------

  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === "visible" && !getAccessToken()) {
        const path = window.location.pathname;
        if (path !== "/login" && path !== "/forgot-password" && path !== "/reset-password") {
          await ensureTokenRefreshed().catch(() => {});
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // ---------- Refresh profile ----------

  const refreshProfile = async () => {
    try {
      const userRes = await api.get("/v1/user");

      const userData = userRes.data as User;
      const roleNames = getUserRoleNames(userData.roles as unknown[]);
      const map = await ensureRoleMap();
      if (!Array.isArray(userData.permissions)) {
        userData.permissions = resolvePermissions(roleNames, map);
      }
      const scope = await resolveScopeFromUser(userData);
      setUserScope(scope);
      setUser(userData);
    } catch (err) {
      console.error("Failed to refresh profile:", err);
    }
  };

  // ---------- Login ----------

  const login = async (identifier: string, password: string, rememberMe = false) => {
    // Reset cached role map on fresh login
    roleMapRef.current = null;

    await api.post("/v1/auth/login", {
      login: identifier,
      password,
      remember_me: rememberMe,
    });

    const profileRes = await api.get("/v1/user");

    const userData = profileRes.data as User;
    const roleNames = getUserRoleNames(userData.roles as unknown[]);

    if (roleNames.some((n) => RESTRICTED_ROLES.has(n.toLowerCase()))) {
      await api.post("/v1/auth/logout").catch(() => {});
      throw new Error("ROLE_RESTRICTED");
    }

    const map = await ensureRoleMap();
    if (!Array.isArray(userData.permissions)) {
      userData.permissions = resolvePermissions(roleNames, map);
    }
    const scope = await resolveScopeFromUser(userData);
    setUserScope(scope);
    setUser(userData);
  };

  // ---------- Logout ----------

  const isLoggingOutRef = useRef(false);

  const logout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setIsLoading(true);

    try {
      await api.post("/v1/auth/logout");
    } catch {
      // swallow
    }

    roleMapRef.current = null;
    setUserScope(null);
    clearAccessToken();
    setUser(null);

    if (typeof window !== "undefined") {
      sessionStorage.setItem("show_logout_toast", "true");
      window.location.href = "/login";
      return;
    }

    isLoggingOutRef.current = false;
    setIsLoading(false);
  };

  // ---------- RBAC helpers ----------

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    if (hasRole("Super Admin")) return true;
    return (user.permissions || []).some(
      (p) => p.toLowerCase() === permission.toLowerCase()
    );
  };

  const hasRole = (roleName: string): boolean => {
    if (!user || !user.roles || user.roles.length === 0) return false;
    const target = roleName.toLowerCase();
    return (user.roles as unknown[]).some((r) => getRoleName(r).toLowerCase() === target);
  };

  const hasRoleType = (roleType: string): boolean => {
    if (!user || !user.roles || user.roles.length === 0) return false;
    if (!roleMapRef.current) return false;

    const target = roleType.toLowerCase();
    const roleNames = getUserRoleNames(user.roles as unknown[]);

    return roleNames.some((name) => {
      const entry = roleMapRef.current!.get(name.toLowerCase());
      return entry?.roleType.toLowerCase() === target;
    });
  };

  // ---------- Memoised context value ----------

  const contextValue = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      logout,
      hasPermission,
      hasRole,
      hasRoleType,
      refreshProfile,
    }),
    [user, isLoading],
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
