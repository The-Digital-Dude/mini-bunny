import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"

// Called by the client when a cart has been idle for a while — stores a snapshot.
export async function POST(req: Request) {
  try {
    const { sessionId, email, phone, name, items, subtotal } = await req.json()
    if (!sessionId || !items?.length) return NextResponse.json({ ok: true })

    const itemsJson = JSON.stringify(items)
    // the same browser filling a new cart after ordering starts a fresh reminder cycle
    await prisma.abandonedCart.updateMany({
      where: { sessionId, isRecovered: true },
      data: { isRecovered: false, recoveredAt: null, orderId: null, email1SentAt: null, email2SentAt: null, email3SentAt: null, emailSent: false, emailSentAt: null, createdAt: new Date() },
    })
    await prisma.abandonedCart.upsert({
      where: { sessionId },
      create: { sessionId, email: email || null, phone: phone || null, name: name || null, items: itemsJson, subtotal },
      update: { email: email || undefined, phone: phone || undefined, name: name || undefined, items: itemsJson, subtotal, updatedAt: new Date() },
    })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("abandoned-cart upsert failed", err)
    return NextResponse.json({ ok: true })
  }
}
