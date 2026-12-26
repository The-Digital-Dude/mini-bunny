import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { listProducts } from "@/lib/appProducts"
import { parseChatOrder } from "@/lib/parseChatOrder"

/** Reads a pasted chat the same way the website does, and finds the products it names. */
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { text } = await req.json().catch(() => ({ text: "" }))
  if (typeof text !== "string" || !text.trim()) return NextResponse.json({ error: "Paste the chat first" }, { status: 400 })

  const read = parseChatOrder(text.slice(0, 4000))
  const found = await Promise.all(read.codes.slice(0, 10).map(async ({ code, quantity }) => {
    const matches = await listProducts(prisma, {
      OR: [{ variants: { some: { sku: { contains: code, mode: "insensitive" } } } }, { name: { contains: code, mode: "insensitive" } }],
    }, { take: 20 })
    // an exact product code wins; otherwise only an unmistakable single match
    const exact = matches.find((p) => p.variants.some((v) => v.sku.replace(/[^a-z0-9]/gi, "").toUpperCase() === code))
    return { code, quantity, product: exact ?? (matches.length === 1 ? matches[0] : null) }
  }))

  return NextResponse.json({ ...read, found })
}
