import { withLinePhotos } from "@/lib/variantImage"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { revalidatePath } from "next/cache"
import { logAudit } from "@/lib/auditLog"
import { addStock } from "@/lib/stock"
import { heldQty, RELEASED } from "@/lib/orderAdmin"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: true,
        address: true,
        items: { include: { product: { include: { images: true } } } },
        payment: true,
        delivery: true,
        statusLogs: { orderBy: { createdAt: "desc" } },
      },
    })
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
    return NextResponse.json(withLinePhotos(order))
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

/** Permanently remove an order. Anything it still holds goes back to stock. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const order = await prisma.order.findUnique({ where: { id }, include: { items: true, payment: true, delivery: true } })
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

    await prisma.$transaction(async (tx) => {
      if (!RELEASED.includes(order.status)) {
        for (const i of order.items) await addStock(tx, i.variantId, heldQty(i), "SALE_CANCELLED", order.orderNumber)
      }
      await tx.returnItem.deleteMany({ where: { orderItem: { orderId: id } } })
      await tx.returnRequest.deleteMany({ where: { orderId: id } })
      await tx.affiliateConversion.deleteMany({ where: { orderId: id } })
      await tx.payment.deleteMany({ where: { orderId: id } })
      await tx.delivery.deleteMany({ where: { orderId: id } })
      await tx.order.delete({ where: { id } })
    }, { timeout: 30000 })

    // the audit log keeps a copy of what was removed
    await logAudit({ actorId: session!.user.id, actorEmail: session!.user.email, actorRole: session!.user.role, action: "order.delete", entityType: "Order", entityId: id, before: order })
    revalidatePath("/", "layout")
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error("Order delete error", error)
    return NextResponse.json({ error: "Could not delete the order" }, { status: 500 })
  }
}
