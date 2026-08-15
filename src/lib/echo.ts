import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getAccessToken } from "./authToken";

if (typeof window !== "undefined") {
  (window as Window & typeof globalThis & { Pusher: typeof Pusher }).Pusher = Pusher;
}

let echoInstance: ReturnType<typeof createEchoInstance> | null = null;
let currentToken: string | null = null;

function createEchoInstance(activeToken: string) {
  return new Echo({
    broadcaster: "reverb",
    key: process.env.NEXT_PUBLIC_REVERB_APP_KEY || "internity_key",
    wsHost: process.env.NEXT_PUBLIC_WS_HOST || process.env.NEXT_PUBLIC_REVERB_HOST || (typeof window !== "undefined" ? window.location.hostname : "localhost"),
    wsPort: process.env.NEXT_PUBLIC_WS_PORT ? Number(process.env.NEXT_PUBLIC_WS_PORT) : (process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : 8080),
    wssPort: process.env.NEXT_PUBLIC_WS_PORT ? Number(process.env.NEXT_PUBLIC_WS_PORT) : (process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : 8080),
    forceTLS: (process.env.NEXT_PUBLIC_WS_SCHEME || process.env.NEXT_PUBLIC_REVERB_SCHEME) === "https",
    enabledTransports: ["ws", "wss"],
    authEndpoint: "/api/broadcasting/auth",
    auth: {
      headers: {
        Authorization: `Bearer ${activeToken}`,
        Accept: "application/json",
      },
    },
  });
}

export const getEcho = (token?: string | null) => {
  if (typeof window === "undefined") return null;

  const activeToken = token || getAccessToken();
  if (!activeToken) {
    if (echoInstance) {
      echoInstance.disconnect();
      echoInstance = null;
    }
    return null;
  }

  // If already instantiated with the same token, return it
  if (echoInstance && currentToken === activeToken) {
    return echoInstance;
  }

  // If token changed or disconnected, recreate
  if (echoInstance) {
    echoInstance.disconnect();
  }

  try {
    echoInstance = createEchoInstance(activeToken);
    currentToken = activeToken;
    return echoInstance;
  } catch (err) {
    console.error("Laravel Echo connection error:", err);
    return null;
  }
};

export const disconnectEcho = () => {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
    currentToken = null;
  }
};
