// Notifications only. Nothing is cached, so shoppers always get the current shop.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

self.addEventListener("push", (event) => {
  let data = {}
  try { data = event.data.json() } catch {}
  event.waitUntil(self.registration.showNotification(data.title || "Mini Bunny", { body: data.body || "", icon: "/icon.png", data: { url: data.url || "/" } }))
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow(new URL(event.notification.data.url, self.location.origin).href))
})
