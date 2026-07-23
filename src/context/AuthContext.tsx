"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from "react";
import { User } from "@/types";
import { api, ensureTokenRefreshed } from "@/lib/api";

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

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("user") || sessionStorage.getItem("user");
      return cached ? JSON.parse(cached) : null;
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchPermissionsForUser = async (userData: User): Promise<User> => {
    if (!userData || !userData.roles || userData.roles.length === 0) {
      return userData;
    }
    
    try {
      const allPermissionCodes: string[] = [];
      const userRoleNames = userData.roles.map((r: any) => typeof r === "string" ? r : r.name);

      // Fetch all roles to map names to IDs
      const rolesRes = await api.get("/v1/system/roles");
      const allRoles = rolesRes.data || [];

      // Find matching role IDs
      const userRoleIds = allRoles
        .filter((r: any) => userRoleNames.includes(r.name))
        .map((r: any) => r.id);

      if (userRoleIds.length > 0) {
        // Fetch all system permissions to map IDs to codes
        const sysPermsRes = await api.get("/v1/system/permissions");
        const flatPerms = sysPermsRes.data || [];

        for (const roleId of userRoleIds) {
          const permIdsRes = await api.get(`/v1/system/roles/${roleId}/permissions`);
          const activePermIds = permIdsRes.data || [];

          activePermIds.forEach((id: number) => {
            const perm = flatPerms.find((p: any) => p.id === id);
            if (perm && perm.code) {
              allPermissionCodes.push(perm.code);
            }
          });
        }
      }

      userData.permissions = [...new Set(allPermissionCodes)];
    } catch (e) {
      console.error("Failed to dynamically load user permissions:", e);
    }
    
    return userData;
  };

  useEffect(() => {
    async function syncProfile() {
      try {
        // Ensure token refreshed using shared promise
        try {
          await ensureTokenRefreshed();
        } catch {
          // Boot refresh failed (not logged in / cookie expired) -> stop immediately
          setUser(null);
          if (typeof window !== "undefined") {
            const { clearAccessToken } = await import("@/lib/authToken");
            clearAccessToken();
          }
          setIsLoading(false);
          return;
        }

        const response = await api.get("/v1/user");
        let userData = response.data as User;
        userData = await fetchPermissionsForUser(userData);

        // Block Siswa and Orang Tua roles from web session
        const isRestricted = userData.roles.some((r) => {
          const roleName = typeof r === "string" ? r : r.name;
          return roleName?.toLowerCase() === "siswa" || roleName?.toLowerCase() === "orang tua";
        });

        if (isRestricted) {
          await api.post("/v1/auth/logout").catch(() => {});
          setUser(null);
          if (typeof window !== "undefined") {
            const { clearAccessToken } = await import("@/lib/authToken");
            clearAccessToken();
          }
        } else {
          setUser(userData);
          if (typeof window !== "undefined") {
            localStorage.setItem("user", JSON.stringify(userData));
          }
        }
      } catch (err) {
        setUser(null);
        if (typeof window !== "undefined") {
          const { clearAccessToken } = await import("@/lib/authToken");
          clearAccessToken();
        }
      } finally {
        setIsLoading(false);
      }
    }
    syncProfile();
  }, []);

  const refreshProfile = async () => {
    try {
      const response = await api.get("/v1/user");
      let userData = response.data as User;
      userData = await fetchPermissionsForUser(userData);
      setUser(userData);
      
      if (typeof window !== "undefined") {
        localStorage.setItem("user", JSON.stringify(userData));
      }
    } catch (err) {
      console.error("Failed to refresh profile:", err);
    }
  };

  const login = async (identifier: string, password: string, rememberMe = false) => {
    // 1. Post login request
    await api.post("/v1/auth/login", {
      login: identifier,
      password: password,
      remember_me: rememberMe
    });

    // 2. Fetch fresh profile details
    const profileResponse = await api.get("/v1/user");
    let userData = profileResponse.data as User;
    userData = await fetchPermissionsForUser(userData);

    // Check if role is restricted (Siswa or Orang Tua)
    const isRestricted = userData.roles.some((r) => {
      const roleName = typeof r === "string" ? r : r.name;
      return roleName?.toLowerCase() === "siswa" || roleName?.toLowerCase() === "orang tua";
    });

    if (isRestricted) {
      // Clear token session immediately on backend
      await api.post("/v1/auth/logout").catch(() => {});
      throw new Error("ROLE_RESTRICTED");
    }

    setUser(userData);
    if (typeof window !== "undefined") {
      localStorage.setItem("user", JSON.stringify(userData));
      document.cookie = "auth_session=true; path=/; SameSite=Lax";
    }
  };

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isLoggingOutRef = useRef(false);

  const logout = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    setIsLoggingOut(true);
    try {
      await api.post("/v1/auth/logout");
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      isLoggingOutRef.current = false;
      setIsLoggingOut(false);
      setUser(null);
      const { clearAccessToken } = await import("@/lib/authToken");
      clearAccessToken();
      if (typeof window !== "undefined") {
        sessionStorage.setItem("show_logout_toast", "true");
      }
      window.location.href = "/login";
    }
  };

  const hasPermission = (permission: string) => {
    if (!user) return false;

    // 1. If backend returns permissions, use them directly
    if (user.permissions && user.permissions.length > 0) {
      return user.permissions.includes(permission);
    }

    // 2. Fallback based on roles if permissions array is empty (for VPS compatibility)
    const userRoles = user.roles.map((r: any) => typeof r === "string" ? r : r.name);

    if (userRoles.some((name: string) => name.toLowerCase() === "super admin")) {
      return true;
    }

    if (userRoles.some((name: string) => name.toLowerCase() === "kepala sekolah")) {
      const kepsekPermissions = [
        "academic-years:read",
        "classes:read",
        "school-users:read",
        "companies:read",
        "audit-logs:read"
      ];
      return kepsekPermissions.includes(permission);
    }

    if (userRoles.some((name: string) => name.toLowerCase() === "hubin")) {
      const hubinPermissions = [
        "academic-years:read",
        "academic-years:create",
        "academic-years:update",
        "academic-years:delete",
        "classes:read",
        "classes:create",
        "classes:update",
        "classes:delete",
        "school-users:read",
        "school-users:create",
        "school-users:update",
        "school-users:delete",
        "audit-logs:read"
      ];
      return hubinPermissions.includes(permission);
    }

    if (userRoles.some((name: string) => name.toLowerCase() === "kaprog/kaprodi")) {
      const kaprogPermissions = [
        "academic-years:read",
        "classes:read",
        "school-users:read"
      ];
      return kaprogPermissions.includes(permission);
    }

    if (userRoles.some((name: string) => name.toLowerCase() === "wali kelas")) {
      const waliPermissions = [
        "classes:read"
      ];
      return waliPermissions.includes(permission);
    }

    return false;
  };

  const hasRole = (roleName: string) => {
    if (!user || !user.roles || user.roles.length === 0) return false;
    return user.roles.some((r) => {
      const name = typeof r === "string" ? r : r.name;
      return name?.toLowerCase() === roleName.toLowerCase();
    });
  };

  const hasRoleType = (roleType: string) => {
    if (!user || !user.roles || user.roles.length === 0) return false;
    const targetType = roleType.toLowerCase();

    // 1. Cek dari properti role_type/type/roleType pada objek role
    const hasMatchingRoleTypeObj = user.roles.some((r: any) => {
      if (typeof r === "object" && r !== null) {
        const type = r.role_type || r.type || r.roleType;
        if (type && type.toLowerCase() === targetType) return true;
      }
      return false;
    });

    if (hasMatchingRoleTypeObj) return true;

    // 2. Fallback mapping berdasarkan nama peran
    const userRoleNames = user.roles.map((r: any) =>
      typeof r === "string" ? r.toLowerCase() : (r.name ? r.name.toLowerCase() : "")
    );

    if (targetType === "company") {
      return userRoleNames.some((name: string) =>
        ["admin perusahaan", "pembimbing perusahaan", "admin pembimbing perusahaan"].includes(name) ||
        name.includes("perusahaan")
      );
    }

    if (targetType === "school") {
      return userRoleNames.some((name: string) =>
        ["kepala sekolah", "kepsek", "hubin", "kaprog", "kaprog/kaprodi", "wali kelas", "pembimbing sekolah", "guru"].includes(name)
      );
    }

    if (targetType === "student") {
      return userRoleNames.some((name: string) => name === "siswa");
    }

    if (targetType === "guardian") {
      return userRoleNames.some((name: string) => name === "orang tua" || name === "orangtua");
    }

    return false;
  };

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
    [user, isLoading]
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
