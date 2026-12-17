import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getMembership, priceItems } from "@/lib/pricing"

// What each cart line will be charged, so checkout shows the same numbers as the order.
export async function POST(req: Request) {
  const { items } = await req.json().catch(() => ({ items: [] }))
  if (!Array.isArray(items) || items.length > 100) return NextResponse.json({ prices: {}, membership: null })
  const userId = (await auth().catch(() => null))?.user?.id
  const [{ lines }, membership] = await Promise.all([priceItems(items, userId), getMembership(userId)])
  const prices = Object.fromEntries(items.map((item: any, i: number) => [item.id, lines[i].price]))
  return NextResponse.json({ prices, membership })
}
