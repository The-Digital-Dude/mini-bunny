export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window

/** Ask permission and save this phone. Returns false if the shopper said no. */
export async function turnOnPush(orderId?: string) {
  if ((await Notification.requestPermission()) !== "granted") return false
  await navigator.serviceWorker.register("/sw.js")
  const registration = await navigator.serviceWorker.ready
  const { publicKey } = await (await fetch("/api/store/push")).json()
  const key = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (publicKey.length % 4)) % 4)), (c) => c.charCodeAt(0))
  const subscription = (await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }))
  const res = await fetch("/api/store/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription, orderId }) })
  if (!res.ok) throw new Error("Could not save")
  return true
}
