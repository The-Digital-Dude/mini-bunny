import { NextResponse } from "next/server"
import { saveSubscription, vapidKeys } from "@/lib/push"

export async function GET() {
  return NextResponse.json({ publicKey: (await vapidKeys()).publicKey })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const ok = await saveSubscription(body.subscription, typeof body.orderId === "string" ? body.orderId.slice(0, 40) : undefined)
  return ok ? NextResponse.json({ ok }) : NextResponse.json({ error: "Could not turn on notifications" }, { status: 400 })
}
