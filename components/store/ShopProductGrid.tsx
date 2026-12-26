"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import ProductCard from "./ProductCard"

type Product = {
  id: string
  name: string
  slug: string
  price: number
  comparePrice: number | null
  images: { url: string }[]
  category: { name: string } | null
  description: string | null
  flashSalePrice: number | null
  flashSaleLabel: string | null
}

type Initial = { products: Product[]; total: number; hasMore: boolean }

// Server-rendered copy of the unfiltered first page, shown before the browser takes over.
export function ShopProductsFallback({ products }: { products: Product[] }) {
  return (
    <div className="flex-1">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-12">
        {products.map((product, i) => (
          <ProductCard key={product.id} product={product as any} priority={i < 2}
            flashSalePrice={product.flashSalePrice ?? undefined} flashSaleLabel={product.flashSaleLabel ?? undefined} />
        ))}
      </div>
    </div>
  )
}

export default function ShopProductGrid({ initial }: { initial: Initial }) {
  const sp = useSearchParams()
  const [products, setProducts] = useState<Product[]>(sp.toString() ? [] : initial.products)
  const [total, setTotal] = useState(sp.toString() ? 0 : initial.total)
  const [hasMore, setHasMore] = useState(sp.toString() ? false : initial.hasMore)
  const [loading, setLoading] = useState(!!sp.toString() || initial.products.length === 0)

  const view = sp.get("view") || "grid"

  const query = sp.toString()

  useEffect(() => {
    const controller = new AbortController()
    // the unfiltered page is already rendered by the server
    if (!query && initial.products.length) {
      setProducts(initial.products); setTotal(initial.total); setHasMore(initial.hasMore); setLoading(false)
      return
    }
    setLoading(true)
    fetch(`/api/store/products?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setProducts(data.products)
        setTotal(data.total)
        setHasMore(data.hasMore)
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [query, initial])

  const take = parseInt(sp.get("take") || "12")

  function loadMoreUrl() {
    const p = new URLSearchParams(sp.toString())
    p.set("take", String(take + 12))
    return `/shop?${p.toString()}`
  }

  if (loading) {
    return (
      <div className="flex-1">
        <div className={view === "list" ? "flex flex-col gap-4" : "grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-12"}>
          {Array.from({ length: take }).map((_, i) => (
            <div key={i} className={`bg-bunny-muted rounded-2xl animate-pulse ${view === "list" ? "h-32" : "aspect-[3/4]"}`} />
          ))}
        </div>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="flex-1">
        <div className="py-20 text-center space-y-4 bg-bunny-muted rounded-2xl border border-bunny-border">
          <p className="text-bunny-text-muted">No products found matching your criteria.</p>
          <Link
            href="/shop"
            className="inline-block px-6 py-2 bg-white border border-bunny-border rounded-full hover:border-bunny-blue text-sm font-medium transition-colors"
          >
            Clear Filters
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1">
      {view === "list" ? (
        <div className="flex flex-col gap-4">
          {products.map((product) => {
            const displayPrice = product.flashSalePrice ?? Number(product.price)
            const img = product.images?.[0]?.url || "/placeholder.jpg"
            return (
              <Link
                key={product.id}
                href={`/shop/${product.slug}`}
                className="flex gap-5 border border-bunny-border rounded-2xl p-4 hover:border-bunny-blue transition-colors group bg-white"
              >
                <div className="relative w-28 h-36 shrink-0 rounded-xl overflow-hidden bg-bunny-muted">
                  <Image src={img} alt={product.name} fill sizes="112px" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="flex flex-col justify-between py-1 flex-1">
                  <div>
                    <p className="text-xs text-bunny-text-muted uppercase tracking-widest mb-1">{product.category?.name}</p>
                    <h3 className="font-heading font-bold text-bunny-navy text-lg leading-tight line-clamp-2">{product.name}</h3>
                    {product.description && (
                      <p className="text-sm text-bunny-text-muted mt-2 line-clamp-2">{product.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <span className="font-mono font-extrabold text-lg text-bunny-navy bg-[var(--c-line,#D4ECFD)] px-2.5 py-1 rounded-lg">৳{displayPrice.toLocaleString()}</span>
                    {product.comparePrice && Number(product.comparePrice) > displayPrice && (
                      <span className="text-sm text-bunny-text-muted line-through">৳{Number(product.comparePrice).toLocaleString()}</span>
                    )}
                    {product.flashSaleLabel && (
                      <span className="text-xs bg-red-100 text-red-600 font-semibold px-2 py-0.5 rounded-full">
                        {product.flashSaleLabel}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-12">
          {products.map((product, i) => (
            <ProductCard
              key={product.id}
              priority={i < 2}
              product={product as any}
              flashSalePrice={product.flashSalePrice ?? undefined}
              flashSaleLabel={product.flashSaleLabel ?? undefined}
            />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="mt-16 text-center border-t border-bunny-border pt-8">
          <p className="text-xs text-bunny-text-muted mb-4">
            Showing {products.length} of {total}
          </p>
          <Link
            href={loadMoreUrl()}
            scroll={false}
            className="inline-block px-12 py-3 bg-bunny-surface border border-bunny-border text-bunny-navy font-medium hover:border-bunny-navy rounded-full transition-colors"
          >
            Load More
          </Link>
        </div>
      )}
    </div>
  )
}
