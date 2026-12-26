import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { listProducts } from "@/lib/appProducts"

/** Products for the app, a page at a time. */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get("q") || "").trim()
  const page = Math.max(1, Number(searchParams.get("page")) || 1)
  const size = 25

  const rows = await listProducts(prisma, {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { variants: { some: { sku: { contains: q, mode: "insensitive" } } } }] } : {}),
    // copies left behind by the duplicate merge have no sizes and cannot be sold
    AND: [{ OR: [{ tags: null }, { NOT: { tags: { contains: "merged-into-" } } }] }],
  }, { skip: (page - 1) * size, take: size + 1 })

  return NextResponse.json({ more: rows.length > size, products: rows.slice(0, size) })
}
