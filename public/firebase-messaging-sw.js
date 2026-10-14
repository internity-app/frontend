// Scripts for firebase and firebase messaging
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

const NOTIFICATIONS_PATH = '/dashboard/system/notifications';

/** Push chat dari backend hanya membawa room_id, jadi tujuan klik dibentuk di sini. */
const resolveTargetUrl = (data) => {
  if (data?.click_action || data?.url) return data.click_action || data.url;
  const type = String(data?.type ?? '').toLowerCase();
  if (type === 'chat' && data?.room_id) {
    return `/dashboard/general/chats/${encodeURIComponent(data.room_id)}`;
  }
  if (type === 'announcement' || data?.announcement_id) {
    return '/dashboard/announcements';
  }
  if (type.includes('attendance') || data?.attendance_id) {
    return '/dashboard/student/attendances';
  }
  if (type.includes('dailyreport') || data?.report_id) {
    return '/dashboard/student/daily-reports';
  }
  if (type.includes('leave') || data?.leave_id) {
    return '/dashboard/student/leaves';
  }
  if (type.includes('weeklyapproval') || data?.approval_id) {
    return '/dashboard/student/weekly-approvals';
  }
  return NOTIFICATIONS_PATH;
};

/**
 * Harus didaftarkan sebelum firebase.messaging() agar berjalan lebih dulu dari handler klik bawaan SDK,
 * yang tidak membuka tab bila payload tidak membawa link.
 */
self.addEventListener('notificationclick', (event) => {
  const notificationData = event.notification.data ?? {};
  const payloadData = notificationData.FCM_MSG?.data ?? notificationData;
  const targetUrl = notificationData.url || resolveTargetUrl(payloadData);

  event.stopImmediatePropagation();
  event.notification.close();

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then(() => client.navigate(targetUrl));
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

// Initialize the Firebase app in the service worker
const firebaseConfig = {
  apiKey: "REDACTED_FIREBASE_API_KEY",
  authDomain: "internity-e93f7.firebaseapp.com",
  projectId: "internity-e93f7",
  storageBucket: "internity-e93f7.firebasestorage.app",
  messagingSenderId: "391437320657",
  appId: "1:391437320657:web:41689aed1cccc4797560f0"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

messaging.onBackgroundMessage((payload) => {
    // Payload dengan blok `notification` sudah ditampilkan SDK; menampilkannya lagi membuat notifikasi ganda.
    if (payload.notification) return undefined;

    const notificationOptions = {
      body: payload.data?.body || '',
      icon: '/InternityLogoTransparant.svg',
      badge: '/InternityLogoTransparant.svg',
      data: {
        ...payload.data,
        url: resolveTargetUrl(payload.data)
      }
    };

    return self.registration.showNotification(payload.data?.title || 'Internity Notification', notificationOptions);
  });
