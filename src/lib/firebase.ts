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

export { app, messaging, getToken, onMessage };
