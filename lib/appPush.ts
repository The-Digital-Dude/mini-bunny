import { createHash } from "crypto"
import prisma from "@/lib/prisma"

// Phones running the admin app. One Setting row each, so no schema change.
const PREFIX = "app_push:"
const TOKEN = /^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$/
/** What staff are told about; admins hear about these and the rest. */
const STAFF_TYPES = ["order", "courier"]
const TYPES = [...STAFF_TYPES, "inventory", "message", "return"]

type Saved = { token: string; userId: string }
type Notice = { type: string; title: string; message: string; href: string }

const keyFor = (token: string) => PREFIX + createHash("sha256").update(token).digest("hex")

export async function saveAppToken(token: unknown, userId: string) {
  if (typeof token !== "string" || token.length > 200 || !TOKEN.test(token)) return false
  const value = JSON.stringify({ token, userId })
  await prisma.setting.upsert({ where: { key: keyFor(token) }, update: { value }, create: { key: keyFor(token), value } })
  return true
}

export async function removeAppToken(token: unknown) {
  if (typeof token === "string") await prisma.setting.deleteMany({ where: { key: keyFor(token) } })
}

/** Tell the phones about new admin alerts. It goes through Expo, so names and numbers are left out. */
export async function sendAppPush(notices: Notice[]) {
  const wanted = notices.filter((n) => TYPES.includes(n.type))
  if (!wanted.length) return
  const rows = await prisma.setting.findMany({ where: { key: { startsWith: PREFIX } } })
  if (!rows.length) return
  const phones = rows.map((r) => JSON.parse(r.value) as Saved)
  // checked each time, so someone who is no longer staff stops hearing
  const users = await prisma.user.findMany({ where: { id: { in: phones.map((p) => p.userId) }, role: { in: ["ADMIN", "STAFF"] } }, select: { id: true, role: true } })
  const roles = new Map(users.map((u) => [u.id, u.role]))

  const messages = phones.flatMap((p) => {
    const role = roles.get(p.userId)
    if (!role) return []
    const mine = role === "ADMIN" ? wanted : wanted.filter((n) => STAFF_TYPES.includes(n.type))
    // a long backlog becomes one notice instead of dozens
    const list = mine.length > 5 ? [{ title: `${mine.length} new alerts`, message: "Open the app to see them", href: "" }] : mine
    return list.map((n) => ({
      to: p.token,
      title: n.title,
      // order and courier messages hold the customer's name; only the amount is sent
      body: n.message.includes("৳") ? n.message.slice(n.message.indexOf("৳")).split(" · ")[0] : n.message,
      data: { href: n.href },
      sound: "default",
      priority: "high",
      channelId: "alerts",
    }))
  })

  const gone: string[] = []
  for (let i = 0; i < messages.length; i += 100) {
    const batch = messages.slice(i, i + 100)
    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(batch),
      signal: AbortSignal.timeout(10_000),
    })
    const out = await res.json().catch(() => null)
    out?.data?.forEach((ticket: any, j: number) => {
      if (ticket?.details?.error === "DeviceNotRegistered") gone.push(keyFor(batch[j].to))
      else if (ticket?.status === "error") console.error("App notification refused", ticket.message)
    })
  }
  if (gone.length) await prisma.setting.deleteMany({ where: { key: { in: gone } } })
}
