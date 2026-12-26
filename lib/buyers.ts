// Buyers are phone numbers, so guests count the same as account holders. Safe to import on the client.

export const GROUPS = [
  ["new", "New", "One order, in the last 60 days"],
  ["repeat", "Repeat", "Two or more orders"],
  ["vip", "VIP", "Five or more orders, or ৳10,000+ delivered"],
  ["quiet", "Quiet", "Bought before, nothing for a while"],
  ["risky", "Risky", "Half or more of their parcels failed"],
] as const
export type GroupId = (typeof GROUPS)[number][0]

export type OrderRow = { shippingPhone: string; shippingName: string; status: string; total: unknown; createdAt: Date }
export type Buyer = { phone: string; name: string; orders: number; delivered: number; spent: number; lastAt: Date; open: boolean; groups: GroupId[] }

export const phoneKey = (p: string) => p.replace(/\D/g, "").slice(-11)

const FAILED = ["CANCELLED", "RETURNED"]

export function buyersFrom(rows: OrderRow[], quietDays: number, now = Date.now()): Buyer[] {
  const map = new Map<string, OrderRow[]>()
  for (const r of rows) {
    const phone = phoneKey(r.shippingPhone || "")
    if (!/^01\d{9}$/.test(phone)) continue
    map.set(phone, [...(map.get(phone) ?? []), r])
  }
  return [...map].map(([phone, list]) => {
    list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    const good = list.filter((o) => !FAILED.includes(o.status))
    const delivered = list.filter((o) => o.status === "DELIVERED")
    const failed = list.length - good.length
    const settled = delivered.length + failed
    const spent = delivered.reduce((s, o) => s + Number(o.total), 0)
    const lastAt = (good[0] ?? list[0]).createdAt
    const age = (now - lastAt.getTime()) / 86_400_000
    const open = good.some((o) => o.status !== "DELIVERED")
    const risky = settled >= 2 && delivered.length / settled <= 0.5
    const groups: GroupId[] = []
    if (risky) groups.push("risky")
    if (good.length === 1 && age < 60) groups.push("new")
    if (good.length >= 2) groups.push("repeat")
    if (good.length >= 5 || spent >= 10_000) groups.push("vip")
    // win-back only those who really received something and have nothing on the way
    if (delivered.length && !open && !risky && age >= quietDays) groups.push("quiet")
    return { phone, name: list[0].shippingName || "", orders: good.length, delivered: delivered.length, spent, lastAt, open, groups }
  }).sort((a, b) => b.spent - a.spent)
}

export const DEFAULT_WINBACK = {
  days: "60",
  discount: "10",
  type: "PERCENTAGE",
  valid: "14",
  winback: "আসসালামু আলাইকুম {name}, Mini Bunny থেকে বলছি। অনেকদিন আপনাকে পাইনি! আপনার জন্য {discount} ছাড়ের কোড: {code} ({valid} দিন পর্যন্ত)। https://www.minibunnybd.com/shop",
  new: "আসসালামু আলাইকুম {name}, Mini Bunny থেকে প্রথম অর্ডারের জন্য ধন্যবাদ। কোনো সমস্যা হলে জানাবেন।",
  repeat: "আসসালামু আলাইকুম {name}, আমাদের সাথে থাকার জন্য ধন্যবাদ। নতুন কালেকশন দেখুন: https://www.minibunnybd.com/shop",
  vip: "আসসালামু আলাইকুম {name}, আপনি আমাদের বিশেষ কাস্টমার। নতুন কালেকশন সবার আগে দেখুন: https://www.minibunnybd.com/shop",
  review: "আসসালামু আলাইকুম {name}, আশা করি পার্সেলটি ভালোভাবে পেয়েছেন। একটি ছবি ও মতামত দিন। ছবি অনুমোদন হলে ৫০ পয়েন্ট পাবেন: {link}",
  points: "আসসালামু আলাইকুম {name}, Mini Bunny-তে আপনার {points} পয়েন্ট জমেছে (৳{value})। পরের অর্ডারে ব্যবহার করতে আমাদের জানান।",
  coupon: "আসসালামু আলাইকুম {name}, আপনার পয়েন্ট দিয়ে ৳{value} ছাড়ের কোড: {code}। https://www.minibunnybd.com/shop",
  birthday: "আসসালামু আলাইকুম {name}, {baby}-এর জন্মদিনের আগাম শুভেচ্ছা! উপহার দেখুন: https://www.minibunnybd.com/shop-by-age",
  age: "আসসালামু আলাইকুম {name}, {baby} এখন {age} বয়সে পা দিচ্ছে। এই বয়সের জিনিস দেখুন: {link}",
}
export type Winback = typeof DEFAULT_WINBACK

export function parseWinback(raw?: string | null): Winback {
  let v: any = {}
  try { v = JSON.parse(raw || "{}") || {} } catch {}
  return Object.fromEntries(Object.entries(DEFAULT_WINBACK).map(([k, d]) => [k, typeof v[k] === "string" && v[k].trim() ? v[k].slice(0, 1000) : d])) as Winback
}

export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m)
