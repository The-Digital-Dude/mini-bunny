import { variantImage } from "@/lib/variantImage"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireOrderStaff } from "@/lib/adminAuth"
import { HELD, TO_BOOK } from "@/lib/appOrderViews"

const PAGE = 25

/** Orders for the app: newest first, with a picture of what was ordered. */
export async function GET(req: Request) {
  const { error } = await requireOrderStaff()
  if (error) return error
  const sp = new URL(req.url).searchParams
  const status = sp.get("status") || ""
  const q = (sp.get("q") || "").trim().slice(0, 60)
  const page = Math.max(1, Number(sp.get("page")) || 1)

  const view = sp.get("view")
  const where: any = view === "book" ? { ...TO_BOOK } : view === "held" ? { ...HELD } : {}
  if (!view && /^[A-Z_]{3,30}$/.test(status)) where.status = status
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { shippingName: { contains: q, mode: "insensitive" } },
      { shippingPhone: { contains: q } },
    ]
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE,
    take: PAGE + 1,
    select: {
      id: true, orderNumber: true, createdAt: true, status: true, total: true, shippingName: true, shippingPhone: true, shippingDistrict: true, shippingAddress: true, paymentMethod: true,
      items: { select: { productName: true, quantity: true, size: true, color: true, product: { select: { images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true } } } } } },
    },
  })

  return NextResponse.json({
    more: orders.length > PAGE,
    orders: orders.slice(0, PAGE).map((o) => ({
      id: o.id, orderNumber: o.orderNumber, createdAt: o.createdAt, status: o.status, total: Number(o.total),
      name: o.shippingName, phone: o.shippingPhone, district: o.shippingDistrict, address: o.shippingAddress, paymentMethod: o.paymentMethod,
      items: o.items.map((i) => ({ name: i.productName, quantity: i.quantity, size: i.size, color: i.color, image: variantImage(i.product?.images, i.size, i.color) ?? null })),
    })),
  })
}
