import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "REDACTED_FIREBASE_API_KEY",
  authDomain: "internity-app.firebaseapp.com",
  projectId: "internity-app",
  storageBucket: "internity-app.firebasestorage.app",
  messagingSenderId: "717762955576",
  appId: "1:717762955576:web:27c6894d834bd9137059cd"
};

const app = initializeApp(firebaseConfig);

let messaging: ReturnType<typeof getMessaging> | null = null;

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  messaging = getMessaging(app);
}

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
    cachedFcmToken = (await getToken(messaging)) || null;
  } catch {
    cachedFcmToken = null;
  }
  return cachedFcmToken;
};

export { app, messaging, getToken, onMessage };
