import { NextResponse } from "next/server"
import type { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { listProducts } from "@/lib/appProducts"
import { getAlertSettings } from "@/lib/adminNotifications"

/** Products for the app, a page at a time. */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get("q") || "").trim()
  const page = Math.max(1, Number(searchParams.get("page")) || 1)
  const size = 25

  // copies left behind by the duplicate merge have no sizes and cannot be sold
  const real: Prisma.ProductWhereInput = { OR: [{ tags: null }, { NOT: { tags: { contains: "merged-into-" } } }] }
  const { lowStock } = await getAlertSettings()
  const views: Record<string, Prisma.ProductWhereInput> = {
    low: { isActive: true, variants: { some: { stock: { gt: 0, lte: lowStock } } } },
    out: { isActive: true, variants: { some: { stock: 0 } } },
    hidden: { isActive: false },
  }
  const view = searchParams.get("view") || ""

  const rows = await listProducts(prisma, {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { variants: { some: { sku: { contains: q, mode: "insensitive" } } } }] } : {}),
    AND: [real, views[view] ?? {}],
  }, { skip: (page - 1) * size, take: size + 1 })

  // the numbers on the filter buttons, needed once per list
  const counts = page === 1
    ? Object.fromEntries(await Promise.all(["", ...Object.keys(views)].map(async (k) => [k || "all", await prisma.product.count({ where: { AND: [real, views[k] ?? {}] } })] as const)))
    : undefined

  return NextResponse.json({ more: rows.length > size, products: rows.slice(0, size), counts })
}
