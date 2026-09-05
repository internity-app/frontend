import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported as isMessagingSupported,
  Messaging,
  MessagePayload,
} from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let app: FirebaseApp | null = null;
let messaging: Messaging | null = null;

export const getFirebaseApp = (): FirebaseApp | null => {
  if (typeof window === "undefined") return null;
  if (!app) {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  }
  return app;
};

export const isNotificationSupported = async (): Promise<boolean> => {
  if (typeof window === "undefined") return false;
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return false;
  }
  try {
    return await isMessagingSupported();
  } catch {
    return false;
  }
};

export const getFirebaseMessaging = async (): Promise<Messaging | null> => {
  if (typeof window === "undefined") return null;
  const supported = await isNotificationSupported();
  if (!supported) return null;

  if (!messaging) {
    const firebaseApp = getFirebaseApp();
    if (firebaseApp) {
      messaging = getMessaging(firebaseApp);
    }
  }
  return messaging;
};

export const requestNotificationPermissionAndGetToken = async (): Promise<string | null> => {
  try {
    const supported = await isNotificationSupported();
    if (!supported) {
      console.warn("[FCM] Push notifications are not supported by this browser.");
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("[FCM] Notification permission was not granted:", permission);
      return null;
    }

    let swRegistration = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
    if (!swRegistration) {
      swRegistration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
    } else {
      await swRegistration.update();
    }
    await navigator.serviceWorker.ready;

    const msg = await getFirebaseMessaging();
    if (!msg) {
      console.warn("[FCM] Messaging instance could not be initialized.");
      return null;
    }

    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || undefined;
    const token = await getToken(msg, {
      serviceWorkerRegistration: swRegistration,
      vapidKey: vapidKey || undefined,
    });

    if (token) {
      localStorage.setItem("fcm_token", token);
      return token;
    } else {
      console.warn("[FCM] No registration token available.");
      return null;
    }
  } catch (error) {
    console.error("[FCM] An error occurred while retrieving token:", error);
    return null;
  }
};

export const listenToForegroundMessages = async (
  callback: (payload: MessagePayload) => void
): Promise<(() => void) | null> => {
  try {
    const msg = await getFirebaseMessaging();
    if (!msg) return null;

    const unsubscribe = onMessage(msg, (payload) => {
      callback(payload);
    });

    return unsubscribe;
  } catch (error) {
    console.error("[FCM] Error setting up foreground message listener:", error);
    return null;
  }
};

export type { MessagePayload };
