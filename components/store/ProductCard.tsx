"use client"

import { oldPrice } from "@/lib/utils"
import Link from "next/link"
import Image from "next/image"
import { Heart, ShoppingBag, Columns2 } from "lucide-react"
import { useWishlistStore } from "@/store/useWishlistStore"
import { useCompareStore } from "@/store/useCompareStore"
import { toast } from "sonner"

export default function ProductCard({
  product,
  flashSalePrice,
  flashSaleLabel,
  priority,
}: {
  product: any
  flashSalePrice?: number
  flashSaleLabel?: string
  priority?: boolean
}) {
  const { toggleItem, isWishlisted } = useWishlistStore()
  const { toggleItem: toggleCompare, hasItem: inCompare } = useCompareStore()
  const wishlisted = isWishlisted(product.id)
  const comparing = inCompare(product.id)

  const images = product.images || []
  const thumbnail = images[0]?.url || "/placeholder.jpg"
  const hoverImage = images[1]?.url || null

  const isNew = (Date.now() - new Date(product.createdAt).getTime()) < 1000 * 60 * 60 * 24 * 7
  const comparePriceNum = oldPrice(product) ?? 0
  const priceNum = Number(product.price) || 0
  const hasCompareDiscount = comparePriceNum > priceNum
  const hasSale = hasCompareDiscount || !!flashSalePrice
  const hasFlashSale = !!flashSalePrice
  const displayPrice = flashSalePrice ?? priceNum
  const isLowStock = product.variants?.reduce((acc: number, v: any) => acc + v.stock, 0) < 5
  const hasSet = !!product.bundleId
  const discountPercent = hasCompareDiscount
    ? Math.round(((comparePriceNum - priceNum) / comparePriceNum) * 100)
    : (flashSalePrice && priceNum > 0)
    ? Math.round(((priceNum - flashSalePrice) / priceNum) * 100)
    : 0
  const sizes = Array.from(new Set(product.variants?.map((v: any) => v.size) || ["S", "M", "L"]))

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault()
    toggleItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
      image: thumbnail,
      category: product.category?.name,
    })
    toast.success(wishlisted ? "Removed from wishlist" : "Added to wishlist")
  }

  return (
    <div className="group relative flex flex-col gap-3 transition-all duration-300">
      {/* Image Box */}
      <div className="relative aspect-[3/4] bg-bunny-muted rounded-xl overflow-hidden cursor-pointer">
        <Link href={`/shop/${product.slug}`} className="absolute inset-0">
          <Image
            src={thumbnail}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 768px) 50vw, 25vw"
            className={`object-cover transition-opacity duration-500 ${hoverImage ? "group-hover:opacity-0" : ""}`}
          />
          {hoverImage && (
            <Image
              src={hoverImage}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 pointer-events-none">
          {isNew && <span className="bg-bunny-navy text-white text-[11px] font-bold uppercase tracking-widest px-2 py-1 rounded-full">New</span>}
          {hasFlashSale && <span className="bg-bunny-error text-white text-[11px] font-bold uppercase tracking-widest px-2 py-1 rounded-full flex items-center gap-1">⚡ {flashSaleLabel}</span>}
          {!hasFlashSale && hasSale && <span className="bg-bunny-blue text-[var(--c-navy,#0D4478)] text-[11px] font-bold uppercase tracking-widest px-2 py-1 rounded-full">Sale</span>}
          {isLowStock && <span className="bg-bunny-error text-white text-[11px] font-bold uppercase tracking-widest px-2 py-1 rounded-full">Low Stock</span>}
          {hasSet && <span className="bg-bunny-blue/90 text-white text-[11px] font-bold uppercase tracking-widest px-2 py-1 rounded-full">Set</span>}
        </div>

        {/* Wishlist & Compare */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            onClick={handleWishlist}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className={`p-1.5 rounded-full backdrop-blur-sm transition-all duration-300 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 ${
              wishlisted
                ? "bg-bunny-error text-white opacity-100 translate-y-0"
                : "bg-white/50 text-bunny-text-muted hover:bg-bunny-error hover:text-white"
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
          </button>
          <button
            onClick={(e) => {
              e.preventDefault()
              toggleCompare({ id: product.id, name: product.name, slug: product.slug, price: Number(product.price), comparePrice: product.comparePrice ? Number(product.comparePrice) : undefined, image: thumbnail, category: product.category?.name, brand: product.brand?.name })
              toast.success(comparing ? "Removed from compare" : "Added to compare", { action: { label: "View", onClick: () => window.location.href = "/compare" } })
            }}
            aria-label={comparing ? "Remove from compare" : "Add to compare"}
            className={`p-1.5 rounded-full backdrop-blur-sm transition-all duration-300 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 delay-75 ${
              comparing
                ? "bg-bunny-blue text-[var(--c-navy,#0D4478)] opacity-100 translate-y-0"
                : "bg-white/50 text-bunny-text-muted hover:bg-bunny-blue hover:text-white"
            }`}
            title="Compare"
          >
            <Columns2 className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Add (Desktop) */}
        <div className="absolute bottom-0 left-0 w-full p-4 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 hidden md:block">
          <Link href={`/shop/${product.slug}`}>
            <button className="w-full bg-white/90 backdrop-blur-sm text-bunny-navy font-medium py-2.5 rounded-full flex items-center justify-center gap-2 hover:bg-bunny-blue hover:text-white transition-colors text-sm shadow-sm">
              <ShoppingBag className="w-4 h-4" /> Quick Add
            </button>
          </Link>
        </div>
      </div>

      {/* Info Box */}
      <div className="flex flex-col gap-1 px-1">
        <p className="text-[11px] uppercase tracking-widest text-bunny-text-muted">{product.category?.name}</p>
        <Link href={`/shop/${product.slug}`} className="font-medium text-sm line-clamp-1 group-hover:text-bunny-blue transition-colors">
          {product.name}
        </Link>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={`font-mono font-extrabold text-base leading-none px-2 py-1 rounded-md ${hasFlashSale ? "text-bunny-error bg-red-50" : "text-[var(--c-navy,#0D4478)] bg-[var(--c-line,#D4ECFD)]"}`}>
            ৳{displayPrice.toLocaleString()}
          </span>
          {(hasSale || hasFlashSale) && (
            <>
              <span className="font-mono text-xs text-bunny-text-muted line-through">
                ৳{Number(comparePriceNum || product.price).toLocaleString()}
              </span>
              <span className="text-[11px] text-bunny-success font-bold bg-bunny-success/10 px-1.5 py-0.5 rounded">
                -{discountPercent}%
              </span>
            </>
          )}
        </div>
        <div className="flex gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {(sizes as string[]).map((size, i) => (
            <span key={i} className="text-[11px] border border-bunny-border text-bunny-text-muted px-1.5 py-0.5 rounded-full">
              {size}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
