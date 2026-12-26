import type { Metadata } from "next"
import Link from "next/link"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import ProductCard from "@/components/store/ProductCard"

export const metadata: Metadata = { title: "Gift List", robots: { index: false, follow: false } }

// The link itself holds the list, so nothing about the family is stored.
export default async function GiftListPage({ searchParams }: { searchParams: Promise<{ items?: string; from?: string }> }) {
  const sp = await searchParams
  const ids = String(sp.items || "").split(",").filter(Boolean).slice(0, 40)
  // a name only: letters, marks and spaces, so a link cannot put a message or address on our page
  const from = String(sp.from || "").replace(/[^\p{L}\p{M} ]/gu, "").trim().slice(0, 30)
  const found = ids.length
    ? await prisma.product.findMany({
        where: { id: { in: ids }, isActive: true },
        include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: true },
      }).catch(() => [])
    : []
  const products = serialize(ids.map((id) => found.find((p) => p.id === id)).filter(Boolean))

  return (
    <div className="container mx-auto space-y-6 px-4 py-8 md:py-12">
      <div className="space-y-2 text-center">
        <h1 className="font-heading text-2xl font-black text-[var(--c-navy,#0D4478)] md:text-3xl">{from ? `${from}'s gift list` : "A gift list for you"}</h1>
        <p className="mx-auto max-w-lg text-sm text-[#55636F]">
          Pick a gift and order it as usual. At checkout, enter the family&apos;s name, phone and address to have it delivered to them.
        </p>
      </div>
      {products.length ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {products.map((p: any) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <p className="text-center text-sm text-[#55636F]">
          Nothing on this list is available now. <Link href="/shop" className="font-bold text-[var(--c-blue,#1F74B2)] underline">Browse the shop</Link>
        </p>
      )}
    </div>
  )
}
