import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { addStock } from "@/lib/stock"
import { OrderError } from "@/lib/orderAdmin"

/** Record which units the customer kept; the rest go back to stock. Once per order. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const { quantities = {}, collected } = await req.json()
    const cash = Math.round(Number(collected))
    if (!(cash >= 0)) throw new OrderError("Enter the cash the courier collected")

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } })
      if (!order) throw new OrderError("Order not found")
      if (order.orderType === "EXCHANGE") throw new OrderError("Settle an exchange from its own panel")
      if (["CANCELLED", "RETURNED", "PENDING"].includes(order.status)) throw new OrderError("This order has not been sent")
      const kept = order.items.map((item) => {
        const n = Number(quantities[item.id])
        if (!Number.isInteger(n) || n < 0 || n > item.quantity) throw new OrderError(`Check the quantity for ${item.productName}`)
        return { item, n }
      })
      if (kept.every((k) => k.n === 0)) throw new OrderError("Nothing was kept. Cancel the order instead.")
      if (kept.every((k) => k.n === k.item.quantity)) throw new OrderError("Everything was kept. Mark the order Delivered instead.")

      const claimed = await tx.order.updateMany({
        where: { id, partialItemsConfirmed: false },
        data: {
          status: "PARTIALLY_DELIVERED",
          partialItemsConfirmed: true,
          partialCollectedAmount: cash,
          paymentStatus: cash > Number(order.shippingCharge) ? "PARTIAL" : "UNPAID",
          amountPaid: cash,
          // sales figures everywhere read the total, so it becomes what was really collected
          total: cash,
          subtotal: Math.max(0, cash - Number(order.shippingCharge)),
          discount: 0,
        },
      })
      if (!claimed.count) throw new OrderError("This partial delivery was already recorded")
      for (const { item, n } of kept) {
        await tx.orderItem.update({ where: { id: item.id }, data: { deliveredQuantity: n } })
        if (n < item.quantity) await addStock(tx, item.variantId, item.quantity - n, "RETURN", order.orderNumber)
      }
      const back = kept.filter((k) => k.n < k.item.quantity).map((k) => `${k.item.quantity - k.n}x ${k.item.productName}`)
      await tx.orderStatusLog.create({
        data: { orderId: id, status: "PARTIALLY_DELIVERED", note: `Cash collected ৳${cash} (order total was ৳${Number(order.total)}). Returned to stock: ${back.join(", ")}` },
      })
    }, { timeout: 30000 })

    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: "order.partial_delivery", entityType: "Order", entityId: id, after: { quantities, collected: cash } })
    revalidatePath("/", "layout")
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: 400 })
    console.error("Partial delivery error", e)
    return NextResponse.json({ error: "Could not record the partial delivery" }, { status: 500 })
  }
}
