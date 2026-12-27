/* nexa-sw.js: handles taps on Nexa pop-ups, even while you are on another site */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", event => {
  const { action, notification } = event;
  const data = notification.data || {};
  notification.close();

  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const tab = tabs[0];
    if (!tab) {
      const query = data.callId ? `?call=${data.callId}&from=${data.from}` : "";
      return self.clients.openWindow("messages.html" + query);
    }
    if (action !== "decline") await tab.focus().catch(() => {});
    if (action) tab.postMessage({ action, ...data });
  })());
});
