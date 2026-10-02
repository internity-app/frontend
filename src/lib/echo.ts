import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getAccessToken } from "./authToken";

declare global {
  interface Window {
    Pusher: typeof Pusher;
    Echo: Echo<"pusher">;
  }
}

let echoInstance: Echo<"pusher"> | null = null;

export function getEcho(): Echo<"pusher"> | null {
  if (typeof window === "undefined") return null;

  if (echoInstance) {
    return echoInstance;
  }

  window.Pusher = Pusher;

  echoInstance = new Echo({
    broadcaster: "pusher",
    key: process.env.NEXT_PUBLIC_PUSHER_APP_KEY || "",
    wsHost: process.env.NEXT_PUBLIC_PUSHER_HOST || window.location.hostname,
    wsPort: process.env.NEXT_PUBLIC_PUSHER_PORT ? Number(process.env.NEXT_PUBLIC_PUSHER_PORT) : undefined,
    wssPort: process.env.NEXT_PUBLIC_PUSHER_PORT ? Number(process.env.NEXT_PUBLIC_PUSHER_PORT) : undefined,
    forceTLS: (process.env.NEXT_PUBLIC_PUSHER_SCHEME || "http") === "https",
    cluster: process.env.NEXT_PUBLIC_PUSHER_APP_CLUSTER || "mt1",
    enabledTransports: ["ws", "wss"],
    authorizer: (channel: { name: string }) => {
      return {
        authorize: (
          socketId: string,
          callback: (error: Error | null, authData: { auth: string; channel_data?: string } | null) => void
        ) => {
          const currentToken = getAccessToken();
          fetch("/api/broadcasting/auth", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: `Bearer ${currentToken}`,
              "X-Client-Type": "web",
            },
            body: JSON.stringify({
              socket_id: socketId,
              channel_name: channel.name,
            }),
          })
            .then((response) => {
              if (!response.ok) {
                throw new Error(`Broadcasting auth failed with status ${response.status}`);
              }
              return response.json();
            })
            .then((data: { auth: string; channel_data?: string }) => {
              callback(null, data);
            })
            .catch((error: Error) => {
              callback(error, null);
            });
        },
      };
    },
  });

  window.Echo = echoInstance;
  return echoInstance;
}

export function disconnectEcho(): void {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
}
