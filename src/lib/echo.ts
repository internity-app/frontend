import Echo from "laravel-echo";
import Pusher from "pusher-js";

if (typeof window !== "undefined") {
  (window as any).Pusher = Pusher;
}

let echoInstance: Echo<any> | null = null;

export const getEcho = (token?: string | null): Echo<any> | null => {
  if (typeof window === "undefined") return null;

  const activeToken = token || localStorage.getItem("access_token") || sessionStorage.getItem("access_token");
  if (!activeToken) {
    if (echoInstance) {
      echoInstance.disconnect();
      echoInstance = null;
    }
    return null;
  }

  // If already instantiated, return it
  if (echoInstance) {
    return echoInstance;
  }

  try {
    echoInstance = new Echo({
      broadcaster: "reverb",
      key: process.env.NEXT_PUBLIC_REVERB_APP_KEY || "internity_key",
      wsHost: process.env.NEXT_PUBLIC_WS_HOST || process.env.NEXT_PUBLIC_REVERB_HOST || (typeof window !== "undefined" ? window.location.hostname : "localhost"),
      wsPort: process.env.NEXT_PUBLIC_WS_PORT ? Number(process.env.NEXT_PUBLIC_WS_PORT) : (process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : 8080),
      wssPort: process.env.NEXT_PUBLIC_WS_PORT ? Number(process.env.NEXT_PUBLIC_WS_PORT) : (process.env.NEXT_PUBLIC_REVERB_PORT ? Number(process.env.NEXT_PUBLIC_REVERB_PORT) : 8080),
      forceTLS: (process.env.NEXT_PUBLIC_WS_SCHEME || process.env.NEXT_PUBLIC_REVERB_SCHEME) === "https",
      enabledTransports: ["ws", "wss"],
      authEndpoint: "/api/v1/broadcasting/auth",
      auth: {
        headers: {
          Authorization: `Bearer ${activeToken}`,
          Accept: "application/json",
        },
      },
    });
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
  }
};
