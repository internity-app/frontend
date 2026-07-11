"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "@/types";
import { api } from "@/lib/api";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (roleName: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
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
        } else {
          setUser(userData);
        }
      } catch (err) {
        setUser(null);
        localStorage.removeItem("user");
      } finally {
        setIsLoading(false);
      }
    }
    syncProfile();
  }, []);

  const login = async (identifier: string, password: string) => {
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

    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = async () => {
    try {
      await api.post("/logout");
    } catch (err) {
      console.error("Logout request failed:", err);
    } finally {
      setUser(null);
      localStorage.removeItem("user");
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
