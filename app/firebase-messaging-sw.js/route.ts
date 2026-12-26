import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  const serviceWorkerCode = `
    importScripts(
  "/firebase/firebase-app-compat.js"
);

importScripts(
  "/firebase/firebase-messaging-compat.js"
);

    firebase.initializeApp(${JSON.stringify(firebaseConfig)});

    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
  /*
   * FCM notification payload is handled automatically.
   * Do not show it manually again, otherwise duplicates
   * may appear on mobile devices.
   */
  if (payload.notification) {
    return;
  }

  // Manually display only data-only messages.
  const title =
    payload.data?.title || "AMR Smart Office";

  const options = {
    body:
      payload.data?.body ||
      "You have a new attendance reminder.",

    icon: "/favicon.ico",

    data: {
      url: payload.data?.url || "/employee/dashboard",
    },

    tag: payload.data?.tag || "attendance-reminder",

    renotify: false,
  };

  self.registration.showNotification(title, options);
});

    self.addEventListener("notificationclick", (event) => {
      event.notification.close();

      const targetUrl =
        event.notification.data?.url || "/employee/dashboard";

      event.waitUntil(
        clients.matchAll({
          type: "window",
          includeUncontrolled: true,
        }).then((windowClients) => {
          for (const client of windowClients) {
            if ("focus" in client) {
              client.navigate(targetUrl);
              return client.focus();
            }
          }

          return clients.openWindow(targetUrl);
        })
      );
    });
  `;

  return new NextResponse(serviceWorkerCode, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Service-Worker-Allowed": "/",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}