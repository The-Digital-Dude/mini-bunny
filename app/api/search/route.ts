import { searchProductIds } from "@/lib/searchProducts"
import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim()
  if (!q || q.length < 2) return NextResponse.json({ products: [] })

  try {
    const ids = (await searchProductIds(q)).slice(0, 8)
    const found = await prisma.product.findMany({
      where: { id: { in: ids } },
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } }, category: true },
    })
    const products = ids.map((id) => found.find((p) => p.id === id)).filter(Boolean)
    return NextResponse.json({ products })
  } catch {
    return NextResponse.json({ products: [] })
  }
}
