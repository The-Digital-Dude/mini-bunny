import prisma from "@/lib/prisma"
import { getStoreProducts } from "@/lib/storeProducts"
import ShopFilters from "@/components/store/ShopFilters"
import ShopTopControls from "@/components/store/ShopTopControls"
import ShopProductGrid, { ShopProductsFallback } from "@/components/store/ShopProductGrid"
import ShopHeading from "@/components/store/ShopHeading"
import { Suspense } from "react"

export const metadata = {
  title: "Shop Baby & Kids Products Online",
  description: "Browse baby and kids clothing, shoes, toys, feeding and safety essentials. Order online in Bangladesh with cash on delivery from Mini Bunny.",
}

export const revalidate = 300 // ISR: revalidate catalog every 5 minutes

export default async function ShopPage() {
  const [categories, brands, initial] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
        parent: true,
      },
      orderBy: { sortOrder: "asc" },
    }).catch(() => []),
    prisma.brand.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
    getStoreProducts(new URLSearchParams()).catch(() => ({ products: [], total: 0, hasMore: false })),
  ])

  return (
    <div className="container mx-auto py-8 md:py-12">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-bunny-border pb-6 mb-8 gap-4">
        <Suspense fallback={<div className="h-16 bg-bunny-muted rounded-xl animate-pulse w-48" />}>
          <ShopHeading categories={categories as any} />
        </Suspense>
        <Suspense fallback={null}>
          <ShopTopControls />
        </Suspense>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        <Suspense fallback={<div className="hidden lg:block w-64 shrink-0" />}>
          <ShopFilters categories={categories as any} brands={brands as any} />
        </Suspense>

        <Suspense fallback={<ShopProductsFallback products={initial.products as any} />}>
          <ShopProductGrid initial={initial as any} />
        </Suspense>
      </div>
    </div>
  )
}
