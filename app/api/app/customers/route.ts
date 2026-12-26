import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

const PAGE = 30

/** Everyone who has ordered, one row per phone number, latest buyer first. */
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const sp = new URL(req.url).searchParams
  const q = (sp.get("q") || "").trim().slice(0, 60)
  const page = Math.max(1, Number(sp.get("page")) || 1)

  const groups = await prisma.order.groupBy({
    by: ["shippingPhone"],
    where: q ? { OR: [{ shippingName: { contains: q, mode: "insensitive" } }, { shippingPhone: { contains: q } }] } : {},
    _count: { _all: true },
    _max: { createdAt: true },
    orderBy: [{ _max: { createdAt: "desc" } }, { shippingPhone: "asc" }],
    skip: (page - 1) * PAGE,
    take: PAGE + 1,
  })
  const rows = groups.slice(0, PAGE).filter((g) => g.shippingPhone)
  const latest = await prisma.order.findMany({
    where: { shippingPhone: { in: rows.map((g) => g.shippingPhone!) } },
    distinct: ["shippingPhone"],
    orderBy: [{ shippingPhone: "asc" }, { createdAt: "desc" }],
    select: { shippingPhone: true, shippingName: true, shippingDistrict: true },
  })
  const by = new Map(latest.map((o) => [o.shippingPhone, o]))

  return NextResponse.json({
    more: groups.length > PAGE,
    customers: rows.map((g) => ({
      id: g.shippingPhone!, phone: g.shippingPhone!, orders: g._count._all, last: g._max.createdAt,
      name: by.get(g.shippingPhone)?.shippingName ?? "", district: by.get(g.shippingPhone)?.shippingDistrict ?? null,
    })),
  })
}
