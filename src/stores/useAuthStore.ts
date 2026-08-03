import { create } from "zustand";
import { User } from "@/types";

export interface AuthState {
  accessToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setAccessToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  setAuth: (token: string | null, user: User | null) => void;
  clearAuth: () => void;
}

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

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  isAuthenticated: false,

  setAccessToken: (token: string | null) => {
    set({
      accessToken: token,
      isAuthenticated: !!token,
    });
    if (token) {
      broadcastAuthEvent("LOGIN");
    }
  },

  setUser: (user: User | null) =>
    set({
      user,
    }),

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
    });
    broadcastAuthEvent("LOGOUT");
  },
}));

// ---------------------------------------------------------------------------
// Multi-Tab Event Listener (Instant Multi-Tab Logout & Session Sync)
// ---------------------------------------------------------------------------

if (typeof window !== "undefined") {
  const handleAuthSync = (type: string) => {
    if (type === "LOGOUT") {
      useAuthStore.setState({
        accessToken: null,
        user: null,
        isAuthenticated: false,
      });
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
}
