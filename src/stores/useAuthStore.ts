import { create } from "zustand";
import { User, LoginPayload, LoginResponse } from "@/types";
import { api, ensureTokenRefreshed } from "@/lib/api";

export interface RoleEntry {
  roleType: string;
  permissionCodes: string[];
}

export interface AuthState {
  accessToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  roleMap: Map<string, RoleEntry>;
  
  // Actions
  setAccessToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  setAuth: (token: string | null, user: User | null) => void;
  clearAuth: () => void;
  
  // Core Methods
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: (force?: boolean) => Promise<void>;
  refreshProfile: () => Promise<void>;
  
  // RBAC Helpers
  hasPermission: (permission: string) => boolean;
  hasRole: (roleName: string) => boolean;
  hasRoleType: (roleType: string) => boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getRoleName(r: unknown): string {
  if (typeof r === "string") return r;
  if (r && typeof r === "object" && "name" in (r as Record<string, unknown>)) {
    return (r as Record<string, string>).name;
  }
  return "";
}

function getUserRoleNames(roles: unknown[]): string[] {
  if (!roles) return [];
  return roles.map(getRoleName).filter(Boolean);
}

const RESTRICTED_ROLES = new Set(["siswa", "orang tua"]);

// ---------------------------------------------------------------------------
// Security Hardening: Multi-Tab Broadcast Channel & Storage Sync
// ---------------------------------------------------------------------------

const AUTH_CHANNEL_NAME = "internity_auth_channel";

let authChannel: BroadcastChannel | null = null;
if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  authChannel = new BroadcastChannel(AUTH_CHANNEL_NAME);
}

const broadcastAuthEvent = (type: "LOGIN" | "LOGOUT") => {
  if (authChannel) {
    try {
      authChannel.postMessage({ type, timestamp: Date.now() });
    } catch {
      // Ignore broadcast errors
    }
  }
  if (typeof window !== "undefined") {
    // Storage event fallback for multi-tab sync
    localStorage.setItem("internity_auth_event", JSON.stringify({ type, timestamp: Date.now() }));
  }
};

export const useAuthStore = create<AuthState>((set, get) => {
  const ensureRoleMap = async (): Promise<Map<string, RoleEntry>> => {
    let map = get().roleMap;
    if (map.size > 0) return map;

    try {
      const res = await api.get("/v1/system/roles");
      const roles = res.data?.data || res.data || [];

      map = new Map<string, RoleEntry>();
      for (const role of roles) {
        const codes: string[] = (role.permissions || []).map((p: { code: string }) => p.code).filter(Boolean);
        map.set(role.name.toLowerCase(), { roleType: role.role_type, permissionCodes: codes });
      }

      set({ roleMap: map });
      return map;
    } catch {
      return new Map();
    }
  };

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

  return {
    accessToken: null,
    user: null,
    isAuthenticated: false,
    isLoading: true,
    roleMap: new Map(),

    setAccessToken: (token: string | null) => {
      set({
        accessToken: token,
        isAuthenticated: !!token,
      });
      if (token) {
        broadcastAuthEvent("LOGIN");
      }
    },

    setUser: (user: User | null) => set({ user }),

    setAuth: (token: string | null, user: User | null) => {
      set({
        accessToken: token,
        user,
        isAuthenticated: !!token,
      });
      if (token) {
        broadcastAuthEvent("LOGIN");
      }
    },

    clearAuth: () => {
      set({
        accessToken: null,
        user: null,
        isAuthenticated: false,
        roleMap: new Map(),
      });
      broadcastAuthEvent("LOGOUT");
    },

    // ---------- Core Methods ----------

    bootstrap: async () => {
      if (typeof window !== "undefined") {
        const path = window.location.pathname;
        if (path === "/login" || path === "/forgot-password" || path === "/reset-password") {
          set({ isLoading: false });
          return;
        }
      }

      try {
        if (!get().accessToken) {
          await ensureTokenRefreshed();
        }

        const userRes = await api.get("/v1/user");
        const userData = userRes.data as User;
        const roleNames = getUserRoleNames(userData.roles as unknown[]);

        if (roleNames.some((n) => RESTRICTED_ROLES.has(n.toLowerCase()))) {
          await api.post("/v1/auth/logout").catch(() => {});
          get().clearAuth();
        } else {
          const map = await ensureRoleMap();
          if (!Array.isArray(userData.permissions)) {
            userData.permissions = resolvePermissions(roleNames, map);
          }
          set({ user: userData, isAuthenticated: true });
        }
      } catch {
        get().clearAuth();
      } finally {
        set({ isLoading: false });
      }
    },

    login: async (identifier: string, password: string, rememberMe = false) => {
      set({ roleMap: new Map() }); // reset cache

      const payload: LoginPayload = {
        login: identifier,
        password,
        remember_me: rememberMe,
      };

      await api.post<LoginResponse>("/v1/auth/login", payload);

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
      set({ user: userData, isAuthenticated: true });
    },

    logout: async (force = false) => {
      set({ isLoading: true });

      if (!force) {
        try {
          const res = await api.post("/v1/auth/logout");
          if (typeof window !== "undefined" && res.data?.message) {
            sessionStorage.setItem("logout_message", res.data.message);
          }
        } catch {
          // swallow
        }
      }

      get().clearAuth();

      if (typeof window !== "undefined") {
        window.location.href = "/login";
        return;
      }
      
      set({ isLoading: false });
    },

    refreshProfile: async () => {
      try {
        const userRes = await api.get("/v1/user");
        const userData = userRes.data as User;
        const roleNames = getUserRoleNames(userData.roles as unknown[]);
        const map = await ensureRoleMap();
        if (!Array.isArray(userData.permissions)) {
          userData.permissions = resolvePermissions(roleNames, map);
        }
        set({ user: userData });
      } catch (err) {
        console.error("Failed to refresh profile:", err);
      }
    },

    // ---------- RBAC Helpers ----------

    hasRole: (roleName: string) => {
      const user = get().user;
      if (!user || !user.roles || user.roles.length === 0) return false;
      const target = roleName.toLowerCase();
      return (user.roles as unknown[]).some((r) => getRoleName(r).toLowerCase() === target);
    },

    hasPermission: (permission: string) => {
      const user = get().user;
      if (!user) return false;
      if (get().hasRole("Super Admin")) return true;
      return (user.permissions || []).some((p) => p.toLowerCase() === permission.toLowerCase());
    },

    hasRoleType: (roleType: string) => {
      const user = get().user;
      const roleMap = get().roleMap;
      if (!user || !user.roles || user.roles.length === 0) return false;
      if (roleMap.size === 0) return false;

      const target = roleType.toLowerCase();
      const roleNames = getUserRoleNames(user.roles as unknown[]);

      return roleNames.some((name) => {
        const entry = roleMap.get(name.toLowerCase());
        return entry?.roleType.toLowerCase() === target;
      });
    },
  };
});

// ---------------------------------------------------------------------------
// Multi-Tab Event Listener (Instant Multi-Tab Logout & Session Sync)
// ---------------------------------------------------------------------------

if (typeof window !== "undefined") {
  const handleAuthSync = (type: string) => {
    if (type === "LOGOUT") {
      useAuthStore.getState().clearAuth();
      if (
        window.location.pathname !== "/login" &&
        window.location.pathname !== "/forgot-password" &&
        window.location.pathname !== "/reset-password" &&
        window.location.pathname !== "/"
      ) {
        window.location.href = "/login";
      }
    }
  };

  if (authChannel) {
    authChannel.onmessage = (event) => {
      if (event.data?.type) {
        handleAuthSync(event.data.type);
      }
    };
  }

  window.addEventListener("storage", (e) => {
    if (e.key === "internity_auth_event" && e.newValue) {
      try {
        const data = JSON.parse(e.newValue);
        if (data?.type) {
          handleAuthSync(data.type);
        }
      } catch {
        // Ignore parse error
      }
    }
  });

  // Tab Visibility Restoration
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState === "visible" && !useAuthStore.getState().accessToken) {
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/forgot-password" && path !== "/reset-password") {
        await ensureTokenRefreshed().catch(() => {});
      }
    }
  });
}
