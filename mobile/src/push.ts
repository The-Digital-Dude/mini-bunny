import { Platform } from "react-native"
import * as Notifications from "expo-notifications"
import Constants from "expo-constants"
import { api } from "./api"

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
})

let token: string | null = null

/** Ask to send alerts to this phone. Returns why not, or "" when it worked. */
export async function registerPush(): Promise<string> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("alerts", { name: "Store alerts", importance: Notifications.AndroidImportance.HIGH, sound: "default" })
    }
    let { status } = await Notifications.getPermissionsAsync()
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status
    if (status !== "granted") return "Alerts are off. Allow notifications for this app in your phone's settings."
    token = (await Notifications.getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId })).data
    await api("/api/app/push", "POST", { token })
    return ""
  } catch (e: any) {
    return `Alerts could not be set up: ${e.message}`
  }
}

/** Called before signing out, so the next person on this phone does not get your alerts. */
export async function forgetPush() {
  if (token) await api("/api/app/push", "DELETE", { token }).catch(() => {})
  token = null
}

/** Runs `open` with the order id when an order alert is tapped, or "" for any other alert. */
export function onAlertTap(open: (orderId: string) => void) {
  const handle = (r: Notifications.NotificationResponse | null) => {
    if (!r) return
    const href = String(r.notification.request.content.data?.href ?? "")
    open(href.match(/^\/admin\/orders\/([A-Za-z0-9_-]+)$/)?.[1] ?? "")
    Notifications.clearLastNotificationResponse()
  }
  // the tap that opened a closed app
  handle(Notifications.getLastNotificationResponse())
  const listener = Notifications.addNotificationResponseReceivedListener(handle)
  return () => listener.remove()
}
