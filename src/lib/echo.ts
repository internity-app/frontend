import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { authClient } from '@/plugins/authClient';
import { REFRESH_MARGIN_MS, refreshAccessToken } from '@/services/Authentication/session.service';
import { useAuthStore } from '@/stores/auth';

type ChatEcho = Echo<'reverb'>;

declare global {
  interface Window {
    Pusher: typeof Pusher;
  }
}

interface BroadcastAuthResponse {
  auth: string;
  channel_data?: string;
}

let echoInstance: ChatEcho | null = null;

const resolveAuthEndpoint = (): string => {
  const origin = import.meta.env.DEV ? window.location.origin : new URL(String(import.meta.env.VITE_API_BASE_URL)).origin;
  return `${origin}/api/broadcasting/auth`;
};

const resolveAccessToken = async (): Promise<string | null> => {
  const authStore = useAuthStore();
  if (!authStore.access_token) return null;
  if (authStore.isTokenExpiringSoon(REFRESH_MARGIN_MS)) {
    try {
      return await refreshAccessToken(authStore.access_token);
    } catch {
      return authStore.access_token;
    }
  }
  return authStore.access_token;
};

export const connectEcho = (): ChatEcho => {
  if (echoInstance) return echoInstance;

  window.Pusher = Pusher;

  const port = Number(import.meta.env.VITE_PUBLIC_REVERB_PORT) || undefined;
  const scheme = String(import.meta.env.VITE_PUBLIC_REVERB_SCHEME ?? 'http');

  echoInstance = new Echo({
    broadcaster: 'reverb',
    key: String(import.meta.env.VITE_PUBLIC_REVERB_APP_KEY ?? ''),
    wsHost: String(import.meta.env.VITE_PUBLIC_REVERB_HOST ?? window.location.hostname),
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        resolveAccessToken()
          .then((token) =>
            authClient.post<BroadcastAuthResponse>(
              resolveAuthEndpoint(),
              { socket_id: socketId, channel_name: channel.name },
              { withCredentials: false, headers: { Authorization: `Bearer ${token ?? ''}` } }
            )
          )
          .then((response) => callback(null, response.data))
          .catch((error: Error) => callback(error, null));
      },
    }),
  });

  return echoInstance;
};

export const getEcho = (): ChatEcho | null => echoInstance;

export const getSocketId = (): string | null => echoInstance?.socketId() ?? null;

export const disconnectEcho = (): void => {
  if (!echoInstance) return;
  echoInstance.disconnect();
  echoInstance = null;
};
