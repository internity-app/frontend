"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from "react";
import { User } from "@/types";
import { api, ensureTokenRefreshed } from "@/lib/api";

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

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const RESTRICTED_ROLES = new Set(["siswa", "orang tua"]);

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Cache: role-name -> { roleType, permissionCodes[] }
  // Populated once from GET /v1/system/roles
  const roleMapRef = useRef<Map<string, RoleEntry> | null>(null);

  // Proactive token refresh interval handle
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // ---------- Load role map (lazy, cached) ----------

  const ensureRoleMap = async (): Promise<Map<string, RoleEntry>> => {
    if (roleMapRef.current) return roleMapRef.current;

    const res = await api.get("/v1/system/roles");
    const roles: any[] = res.data || [];

    const map = new Map<string, RoleEntry>();
    for (const role of roles) {
      const codes: string[] = (role.permissions || []).map((p: any) => p.code).filter(Boolean);
      map.set(role.name, { roleType: role.role_type, permissionCodes: codes });
    }

    roleMapRef.current = map;
    return map;
  };

  // ---------- Resolve permissions from role names ----------

  const resolvePermissions = (roleNames: string[], map: Map<string, RoleEntry>): string[] => {
    const codes = new Set<string>();
    for (const name of roleNames) {
      const entry = map.get(name);
      if (entry) {
        for (const code of entry.permissionCodes) codes.add(code);
      }
    }
    return [...codes];
  };

  // ---------- Boot / sync profile ----------

  useEffect(() => {
    let cancelled = false;

    async function syncProfile() {
      try {
        try {
          await ensureTokenRefreshed();
        } catch {
          if (cancelled) return;
          setUser(null);
          if (typeof window !== "undefined") {
            const { clearAccessToken } = await import("@/lib/authToken");
            clearAccessToken();
          }
          setIsLoading(false);
          return;
        }

        const [userRes] = await Promise.all([
          api.get("/v1/user"),
          ensureRoleMap(), 
        ]);

        if (cancelled) return;
        const userData = userRes.data as User;
        const roleNames = getUserRoleNames(userData.roles as unknown[]);

        // Block restricted roles
        if (roleNames.some((n) => RESTRICTED_ROLES.has(n.toLowerCase()))) {
          await api.post("/v1/auth/logout").catch(() => {});
          setUser(null);
          if (typeof window !== "undefined") {
            const { clearAccessToken } = await import("@/lib/authToken");
            clearAccessToken();
          }
        } else {
          const map = roleMapRef.current!;
          userData.permissions = resolvePermissions(roleNames, map);
          setUser(userData);
        }
      } catch {
        if (cancelled) return;
        setUser(null);
        if (typeof window !== "undefined") {
          const { clearAccessToken } = await import("@/lib/authToken");
          clearAccessToken();
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    syncProfile();
    return () => { cancelled = true; };
  }, []);

  // ---------- Proactive token refresh ----------

  useEffect(() => {
    if (!user) {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
      return;
    }

    // Phase 1: refresh every 10 min (before 15 min expiry)
    refreshIntervalRef.current = setInterval(() => {
      ensureTokenRefreshed().catch(() => {});
    }, 10 * 60 * 1000);

    // Phase 2: refresh on visibility change (user returns to tab)
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        ensureTokenRefreshed().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
        refreshIntervalRef.current = null;
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [user]);

  // ---------- Refresh profile ----------

  const refreshProfile = async () => {
    try {
      const [userRes] = await Promise.all([
        api.get("/v1/user"),
        ensureRoleMap(),
      ]);

      const userData = userRes.data as User;
      const roleNames = getUserRoleNames(userData.roles as unknown[]);
      const map = roleMapRef.current!;
      userData.permissions = resolvePermissions(roleNames, map);
      setUser(userData);
    } catch (err) {
      console.error("Failed to refresh profile:", err);
    }
  };

  // ---------- Login ----------

  const login = async (identifier: string, password: string, rememberMe = false) => {
    await api.post("/v1/auth/login", {
      login: identifier,
      password,
      remember_me: rememberMe,
    });

    const [profileRes] = await Promise.all([
      api.get("/v1/user"),
      ensureRoleMap(),
    ]);

    const userData = profileRes.data as User;
    const roleNames = getUserRoleNames(userData.roles as unknown[]);

    if (roleNames.some((n) => RESTRICTED_ROLES.has(n.toLowerCase()))) {
      await api.post("/v1/auth/logout").catch(() => {});
      throw new Error("ROLE_RESTRICTED");
    }

    const map = roleMapRef.current!;
    userData.permissions = resolvePermissions(roleNames, map);
    setUser(userData);
  };

  // ---------- Logout ----------

  const isLoggingOutRef = useRef(false);

  const logout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    // Clean up proactive refresh before navigational logout
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
    try {
      await api.post("/v1/auth/logout");
    } catch {
      // swallow
    } finally {
      isLoggingOutRef.current = false;
      setUser(null);
      const { clearAccessToken } = await import("@/lib/authToken");
      clearAccessToken();
      if (typeof window !== "undefined") {
        sessionStorage.setItem("show_logout_toast", "true");
      }
      window.location.href = "/login";
    }
  };

  // ---------- RBAC helpers ----------

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    return user.permissions.some(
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
      const entry = roleMapRef.current!.get(name);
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
