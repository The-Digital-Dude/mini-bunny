import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import prisma from "@/lib/prisma"
import { getIntegration } from "@/lib/integrations"
import { applyCarrybeeStatus } from "@/lib/courierStatus"

const HEADER = "X-CB-Webhook-Integration-Header"

// Carrybee sends our secret in this header and expects 202 with the same header back.
export async function POST(req: NextRequest) {
  const secret = await getIntegration("carrybee_webhook_secret")
  const given = Buffer.from(req.headers.get(HEADER) || "")
  if (!secret || given.length !== Buffer.from(secret).length || !crypto.timingSafeEqual(given, Buffer.from(secret))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const accepted = () => NextResponse.json({ received: true }, { status: 202, headers: { [HEADER]: secret } })

  const body = await req.json().catch(() => null)
  if (!body?.event) return accepted() // registration check or unknown payload

  const consignmentId = body.consignment_id ? String(body.consignment_id) : ""
  const delivery = consignmentId ? await prisma.delivery.findFirst({ where: { consignmentId, courier: "CARRYBEE" } }) : null
  let orderId = delivery?.orderId
  if (!orderId && body.merchant_order_id) {
    orderId = (await prisma.order.findUnique({ where: { orderNumber: String(body.merchant_order_id) }, select: { id: true } }))?.id
  }
  if (orderId) await applyCarrybeeStatus(orderId, String(body.event))
  return accepted()
}
