import { getIntegration } from "@/lib/integrations"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { runWorkflows } from "@/lib/workflowEngine"
import { processReferral } from "@/lib/referral"

export async function POST(req: Request) {
  const formData = await req.formData()
  const valId = formData.get("val_id") as string
  const formOrderId = formData.get("value_a") as string
  const storeId = await getIntegration("ssl_store_id")
  const storePassword = await getIntegration("ssl_store_password")
  const mode = (await getIntegration("ssl_mode")) || "sandbox"

  const validationUrl =
    mode === "live"
      ? `https://securepay.sslcommerz.com/validator/api/validationserverAPI.php`
      : `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`

  const valRes = await fetch(
    `${validationUrl}?val_id=${valId}&store_id=${storeId}&store_passwd=${storePassword}&format=json`
  )
  const valData = await valRes.json()

  if (valData.status !== "VALID" && valData.status !== "VALIDATED") {
    return NextResponse.json({ ok: false })
  }

  // trust only what SSLCommerz confirms: which order, and how much was paid
  const orderId = String(valData.tran_id || "")
  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (order && (orderId !== formOrderId || Number(valData.amount) + 0.01 < Number(order.total))) {
    return NextResponse.json({ ok: false })
  }
  if (!order || order.paymentStatus === "PAID") return NextResponse.json({ ok: true })

  await prisma.order.update({
    where: { id: orderId },
    data: { paymentStatus: "PAID", status: "CONFIRMED" },
  })
  runWorkflows("PAYMENT_RECEIVED", { orderId: orderId }).catch(() => {})

  const points = Math.floor(Number(order.total) / 10)
  if (points > 0 && order.userId) {
    await prisma.loyaltyPoint.create({
      data: { userId: order.userId, points, type: "PURCHASE", description: `Order ${order.orderNumber}`, orderId },
    }).catch(() => {})
  }

  if (order.userId) {
    const user = await prisma.user.findUnique({ where: { id: order.userId } })
    if (user?.referredByCode) {
      await processReferral(order.userId, user.referredByCode, orderId).catch(() => {})
    }
  }

  return NextResponse.json({ ok: true })
}
