/* Imported by the existing Workbox service worker; no second registration.
 * Generic notifications protect account/financial information on lock screens. */
self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("MiniLoop · Nueva actividad", {
    body: "Tenés novedades. Abrí MiniLoop para revisarlas.",
    icon: "/miniloop-app-192.png",
    badge: "/miniloop-app-192.png",
    tag: "miniloop-activity",
    renotify: false,
    data: { activity: true }
  }));
});
self.addEventListener("notificationclick", event => {
  if (event.notification.data?.activity !== true) return;
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL("/app?actividad=1", self.location.origin).href;
    const windows = await self.clients.matchAll({type:"window",includeUncontrolled:true});
    const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (existing) {
      await existing.focus();
      existing.postMessage({type:"MINILOOP_ACTIVITY_OPEN"});
    } else await self.clients.openWindow(url);
  })());
});
