import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_PUBLIC_FIREBASE_API_KEY as string,
  authDomain: import.meta.env.VITE_PUBLIC_FIREBASE_AUTH_DOMAIN as string,
  projectId: import.meta.env.VITE_PUBLIC_FIREBASE_PROJECT_ID as string,
  storageBucket: import.meta.env.VITE_PUBLIC_FIREBASE_STORAGE_BUCKET as string,
  messagingSenderId: import.meta.env.VITE_PUBLIC_FIREBASE_MESSAGING_SENDER_ID as string,
  appId: import.meta.env.VITE_PUBLIC_FIREBASE_APP_ID as string,
};

const app = initializeApp(firebaseConfig);

let messaging: ReturnType<typeof getMessaging> | null = null;

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  messaging = getMessaging(app);
}

export const FCM_VAPID_KEY = import.meta.env.VITE_PUBLIC_FIREBASE_VAPID_KEY as string;

let cachedFcmToken: string | null = null;

export const rememberFcmToken = (token: string | null) => {
  cachedFcmToken = token;
};

/**
 * Dipakai saat logout agar backend menghapus device ini. Bila belum tersimpan (mis. setelah refresh),
 * token diambil lagi hanya jika izin notifikasi sudah diberikan sehingga tidak memunculkan prompt.
 */
export const resolveFcmToken = async (): Promise<string | null> => {
  if (cachedFcmToken) return cachedFcmToken;
  if (!messaging || typeof Notification === 'undefined' || Notification.permission !== 'granted') return null;

  try {
    cachedFcmToken = (await getToken(messaging, { vapidKey: FCM_VAPID_KEY })) || null;
  } catch {
    cachedFcmToken = null;
  }
  return cachedFcmToken;
};

export { app, messaging, getToken, onMessage };
