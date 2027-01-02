import { withoutCost } from "@/lib/utils"
import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const cartTotal = Number(req.nextUrl.searchParams.get("cartTotal") || 0)
  const bumps = await prisma.orderBump.findMany({
    where: {
      isActive: true,
      OR: [{ triggerMinTotal: null }, { triggerMinTotal: { lte: cartTotal } }],
    },
    include: {
      product: {
        select: { id: true, name: true, slug: true, price: true, isActive: true, images: { orderBy: { sortOrder: "asc" } }, variants: { where: { stock: { gt: 0 } }, take: 1 } },
      },
    },
    orderBy: { sortOrder: "asc" },
    take: 3,
  })
  return NextResponse.json(withoutCost(bumps.filter((b) => b.product.isActive).map((b) => ({ ...b, variant: b.product.variants[0] ?? null }))))
}
