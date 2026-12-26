import type { Metadata } from "next"
import Link from "next/link"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import ProductCard from "@/components/store/ProductCard"
import AgeFinder from "@/components/store/AgeFinder"
import { AGE_BANDS, ageBands } from "@/lib/babyAge"

export const revalidate = 300

export const metadata: Metadata = {
  title: "Shop by Baby's Age",
  description: "Choose your baby's age or birthday and see clothes, toys, feeding and safety items that suit them. Order online in Bangladesh with cash on delivery.",
}

const PER_PAGE = 24

export default async function ShopByAgePage({ searchParams }: { searchParams: Promise<{ age?: string; page?: string }> }) {
  const sp = await searchParams
  const band = AGE_BANDS.find((b) => b.code === sp.age)
  const all = band
    ? await prisma.product.findMany({
        where: { isActive: true },
        include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: true },
        orderBy: { createdAt: "desc" },
      }).catch(() => [])
    : []
  // things made for this age first, things for every age after them
  const fits = all.filter((p) => ageBands(p).includes(band!.code)).sort((a, b) => ageBands(a).length - ageBands(b).length)
  const pages = Math.max(1, Math.ceil(fits.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))
  const shown = serialize(fits.slice((page - 1) * PER_PAGE, page * PER_PAGE))

  return (
    <div className="container mx-auto space-y-6 px-4 py-8 md:py-12">
      <div className="space-y-2 text-center">
        <h1 className="font-heading text-2xl font-black text-[var(--c-navy,#0D4478)] md:text-3xl">Shop by baby&apos;s age</h1>
        <p className="text-sm text-[#55636F]">Pick an age, or enter a birthday and we will pick it for you.</p>
      </div>
      <nav aria-label="Age" className="flex flex-wrap justify-center gap-2">
        {AGE_BANDS.map((b) => (
          <Link key={b.code} href={`/shop-by-age?age=${b.code}`} aria-current={b.code === band?.code ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold ${b.code === band?.code ? "border-[var(--c-blue,#1F74B2)] bg-[var(--c-blue,#1F74B2)] text-white" : "border-[var(--c-line,#D4ECFD)] bg-white text-[var(--c-navy,#0D4478)] hover:border-[var(--c-blue,#1F74B2)]"}`}>
            {b.label}
          </Link>
        ))}
      </nav>
      <AgeFinder />
      {band && (
        <>
          <p className="text-center text-sm font-semibold text-[var(--c-navy,#0D4478)]">{fits.length} items for {band.label}</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {shown.map((p: any) => <ProductCard key={p.id} product={p} />)}
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-4 text-sm font-bold text-[var(--c-navy,#0D4478)]">
              {page > 1 && <Link href={`/shop-by-age?age=${band.code}&page=${page - 1}`} className="inline-flex min-h-11 items-center">← Previous</Link>}
              <span>Page {page} of {pages}</span>
              {page < pages && <Link href={`/shop-by-age?age=${band.code}&page=${page + 1}`} className="inline-flex min-h-11 items-center">Next →</Link>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
