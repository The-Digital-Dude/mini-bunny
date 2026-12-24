import prisma from "@/lib/prisma"
import { pushOrderStatus } from "@/lib/push"
import { sendSms, smsConfigured } from "@/lib/sms"
import { sendDeliveredEvent } from "@/lib/metaConversionsApi"
import { fillMessage, parseMessages } from "@/lib/messageDefaults"

/** Text the customer about a new order status, if that status is switched on and a gateway is set up. */
export async function sendStatusSms(orderId: string, status: string) {
  try {
    // every status change passes here, so delivery is reported to Meta from here too
    if (status === "DELIVERED") await sendDeliveredEvent(orderId)
    // phones that asked to follow this order
    await pushOrderStatus(orderId, status).catch((e) => console.error("Status notification failed", e))
    if (!(await smsConfigured())) return
    const row = await prisma.setting.findUnique({ where: { key: "message_templates" } })
    const template = parseMessages(row?.value).sms[status]
    if (!template?.on || !template.text) return
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, delivery: true } })
    if (order?.shippingPhone) await sendSms(order.shippingPhone, fillMessage(template.text, order))
  } catch (e) {
    console.error("Status SMS failed", e)
  }
}
