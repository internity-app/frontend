"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "@/types";
import { api } from "@/lib/api";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (roleName: string) => boolean;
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

  useEffect(() => {
    async function syncProfile() {
      try {
        const response = await api.get("/user");
        const userData = response.data as User;

        // Block Siswa and Orang Tua roles from web session
        const isRestricted = userData.roles.some(
          (r) => r.name.toLowerCase() === "siswa" || r.name.toLowerCase() === "orang tua"
        );

        if (isRestricted) {
          await api.post("/logout").catch(() => {});
          setUser(null);
          localStorage.removeItem("user");
          sessionStorage.removeItem("user");
        } else {
          setUser(userData);
          const rememberMe = localStorage.getItem("remember_me") === "true";
          if (rememberMe) {
            localStorage.setItem("user", JSON.stringify(userData));
          } else {
            sessionStorage.setItem("user", JSON.stringify(userData));
          }
        }
      } catch (err) {
        setUser(null);
        localStorage.removeItem("user");
        sessionStorage.removeItem("user");
      } finally {
        setIsLoading(false);
      }
    }
    syncProfile();
  }, []);

  const refreshProfile = async () => {
    try {
      const response = await api.get("/user");
      const userData = response.data as User;
      setUser(userData);
      
      const rememberMe = localStorage.getItem("remember_me") === "true";
      if (rememberMe) {
        localStorage.setItem("user", JSON.stringify(userData));
      } else {
        sessionStorage.setItem("user", JSON.stringify(userData));
      }
    } catch (err) {
      console.error("Failed to refresh profile:", err);
    }
  };

  const login = async (identifier: string, password: string, rememberMe = false) => {
    // 1. Post login request
    await api.post("/login", {
      login: identifier,
      password: password,
    });

    // 2. Fetch fresh profile details
    const profileResponse = await api.get("/user");
    const userData = profileResponse.data as User;

    // Check if role is restricted (Siswa or Orang Tua)
    const isRestricted = userData.roles.some(
      (r) => r.name.toLowerCase() === "siswa" || r.name.toLowerCase() === "orang tua"
    );

    if (isRestricted) {
      // Clear token session immediately on backend
      await api.post("/logout").catch(() => {});
      throw new Error("ROLE_RESTRICTED");
    }

    // Simpan pilihan remember me
    localStorage.setItem("remember_me", rememberMe ? "true" : "false");

    setUser(userData);
    if (rememberMe) {
      localStorage.setItem("user", JSON.stringify(userData));
      sessionStorage.removeItem("user");
    } else {
      sessionStorage.setItem("user", JSON.stringify(userData));
      localStorage.removeItem("user");
    }
  };

  const logout = async () => {
    try {
      await api.post("/logout");
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
      localStorage.removeItem("user");
      sessionStorage.removeItem("user");
      localStorage.removeItem("remember_me");
      if (typeof window !== "undefined") {
        sessionStorage.setItem("show_logout_toast", "true");
      }
      window.location.href = "/login";
    }
  };

  const hasPermission = (permission: string) => {
    if (!user || !user.permissions) return false;
    return user.permissions.includes(permission);
  };

  const hasRole = (roleName: string) => {
    if (!user || !user.roles || user.roles.length === 0) return false;
    return user.roles.some((r) => r.name.toLowerCase() === roleName.toLowerCase());
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        hasPermission,
        hasRole,
        refreshProfile,
      }}
    >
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
