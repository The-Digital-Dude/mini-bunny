"use client"

import { bdHour } from "@/lib/bdTime"
import { useState, useMemo, useEffect } from "react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { useCartStore } from "@/store/useCartStore"
import { useAddonStore } from "@/store/useAddonStore"
import { useCompareStore } from "@/store/useCompareStore"
import { useParentProfile } from "@/hooks/useParentProfile"
import { calculateBabySize } from "@/components/store/SizeQuiz"
import { useStoreInfo } from "@/components/store/StoreInfo"
import NotifyMeForm from "@/components/store/NotifyMeForm"
import SizeGuideModal from "@/components/store/SizeGuideModal"
import WhatsAppOrderButton from "@/components/store/WhatsAppOrderButton"
import { Columns2, Truck, Clock, Sparkles, Baby, Calculator, Check, ArrowRight, Heart, ShoppingBag, Zap, Loader2 } from "lucide-react"

export default function VariantSelector({
  product,
  flashSale,
  attr1Label = "Size",
  attr2Label = "Color",
  categoryId,
  sizeChartImage,
}: {
  product: any
  flashSale?: any
  attr1Label?: string
  attr2Label?: string
  categoryId?: string
  sizeChartImage?: string | null
}) {
  const router = useRouter()
  const variants = product.variants || []
  const { addItem, openCart, closeCart } = useCartStore()
  const { toggleItem: toggleCompare, hasItem: inCompare } = useCompareStore()
  const comparing = inCompare(product.id)
  const { profile } = useParentProfile()

  const sizes = Array.from(new Set(variants.map((v: any) => v.size))) as string[]
  const colors = Array.from(new Set(variants.map((v: any) => v.color))) as string[]

  const first = variants.find((v: any) => v.stock > 0) || variants[0]
  const [selectedSize, setSelectedSize] = useState<string | null>(first?.size || null)
  const [selectedColor, setSelectedColor] = useState<string | null>(first?.color || null)
  // "One Size" / "Default" are placeholders, not real choices
  const showColors = colors.some((c) => c !== "Default")
  const showSizes = sizes.some((s) => s !== "One Size")
  const optionLabel = [selectedSize === "One Size" ? null : selectedSize, selectedColor === "Default" ? null : selectedColor].filter(Boolean).join(" / ")
  const optionColors = colors.filter((c) => variants.some((v: any) => v.size === selectedSize && v.color === c))

  // Not every colour exists in every size: move to one that does
  const pickSize = (size: string) => {
    setSelectedSize(size)
    if (!variants.some((v: any) => v.size === size && v.color === selectedColor))
      setSelectedColor(variants.find((v: any) => v.size === size)?.color ?? null)
  }
  const [showAssistant, setShowAssistant] = useState(false)
  const [assistantAge, setAssistantAge] = useState(6)
  const [assistantWeight, setAssistantWeight] = useState(7.5)
  const [isAdding, setIsAdding] = useState(false)
  const [justAdded, setJustAdded] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)

  // Catalogue links open the exact option: ?v=<variant id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("v")
    const linked = variants.find((x: any) => x.id === id)
    if (linked) {
      setSelectedSize(linked.size)
      setSelectedColor(linked.color)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-apply saved baby profile recommendation if available
  useEffect(() => {
    if (profile && profile.recommendedSize && sizes.includes(profile.recommendedSize)) {
      pickSize(profile.recommendedSize)
    }
  }, [profile, sizes])

  const { sizes: sizeRows } = useStoreInfo()
  const calculatedAssistant = useMemo(() => {
    return calculateBabySize({ ageMonths: assistantAge, weightKg: assistantWeight }, sizeRows)
  }, [assistantAge, assistantWeight, sizeRows])

  const activeVariant = useMemo(() => {
    return variants.find((v: any) => v.size === selectedSize && v.color === selectedColor)
  }, [selectedSize, selectedColor, variants])

  const stock = activeVariant?.stock || 0
  const isOutOfStock = stock === 0
  const isLowStock = stock > 0 && stock <= 5
  const variantEffectivePrice = Number(activeVariant?.price ?? product.price) || 0
  const variantComparePriceRaw = activeVariant?.comparePrice ? Number(activeVariant.comparePrice) : null
  const variantComparePrice = variantComparePriceRaw && variantComparePriceRaw > variantEffectivePrice ? variantComparePriceRaw : null

  // Delivery estimate: order before 3pm -> ships today
  const now = new Date()
  const cutoffHour = 15
  const shipsToday = bdHour(now) < cutoffHour
  const dispatchDay = shipsToday ? "today" : "tomorrow"
  const arrivalDays = "2–4 business days across Bangladesh"

  // Tells the price and photo gallery which option is showing
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("variant-select", { detail: { label: optionLabel, price: variantEffectivePrice } }))
  }, [optionLabel, variantEffectivePrice])

  const prepareCartItem = () => {
    if (!activeVariant) {
      toast.error("Please select a size and color.")
      return null
    }
    if (isOutOfStock) {
      toast.error("This item is currently out of stock.")
      return null
    }

    const basePrice = activeVariant.price ?? product.price
    const finalPrice = flashSale ? (
      flashSale.discountType === "PERCENTAGE" 
        ? Math.max(0, basePrice - Math.round((basePrice * flashSale.discountValue) / 100))
        : Math.max(0, basePrice - flashSale.discountValue)
    ) : basePrice

    const image = (product.images?.find((i: any) => i.alt === optionLabel) ?? product.images?.[0])?.url || ""
    const addons = useAddonStore.getState().picked[product.id] ?? []
    const addonTotal = addons.reduce((s, a) => s + a.price, 0)

    return {
      id: [activeVariant.id, ...addons.map((a) => `${a.id}=${a.value ?? ""}`)].join("|"),
      addons: addons.map((a) => ({ id: a.id, value: a.value })),
      variantId: activeVariant.id,
      productId: product.id,
      productSlug: product.slug,
      name: product.name,
      price: Number(finalPrice) + addonTotal,
      size: selectedSize!,
      color: selectedColor!,
      image,
      quantity: 1,
    }
  }

  const handleAddToCart = () => {
    if (isAdding || isRedirecting) return
    const item = prepareCartItem()
    if (!item) return
    setIsAdding(true)
    addItem(item)
    openCart()
    setJustAdded(true)
    toast.success(`Added to bag!`, {
      description: optionLabel ? `${product.name} — ${optionLabel}` : product.name,
    })
    setTimeout(() => {
      setIsAdding(false)
    }, 400)
    setTimeout(() => {
      setJustAdded(false)
    }, 1800)
  }

  const handleBuyNow = () => {
    if (isAdding || isRedirecting) return
    const item = prepareCartItem()
    if (!item) return
    setIsRedirecting(true)
    addItem(item)
    closeCart()
    router.push("/checkout")
  }

  return (
    <div id="variant-selector" className="space-y-6">
      {/* Saved Baby Profile Recommendation Banner */}
      {profile && profile.babyName && (
        <div className="p-3.5 bg-gradient-to-r from-[var(--c-soft,#E3F3FE)] to-[var(--c-pink-soft,#FFF0F3)] border border-[var(--c-blue,#1F74B2)]/30 rounded-2xl flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl shrink-0">👶</span>
            <div className="text-xs min-w-0">
              <p className="font-bold text-[var(--c-navy,#0D4478)] truncate">
                Fit for {profile.babyName} ({profile.calculatedAgeText})
              </p>
              <p className="text-[#55636F] text-[11px]">
                Recommended size: <strong className="text-[var(--c-blue-dark,#17639B)] font-extrabold">{profile.recommendedSize}</strong>
              </p>
            </div>
          </div>
          {sizes.includes(profile.recommendedSize) && selectedSize !== profile.recommendedSize && (
            <button
              type="button"
              onClick={() => pickSize(profile.recommendedSize)}
              className="px-3 py-1.5 bg-[var(--c-blue,#1F74B2)] hover:bg-[#3B82B8] text-white text-[11px] font-bold rounded-xl transition-colors shrink-0 shadow-xs"
            >
              Select {profile.recommendedSize}
            </button>
          )}
        </div>
      )}

      {/* Colors Selector */}
      {showColors && (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--c-navy,#0D4478)] flex items-center gap-1.5">
              <span>{attr2Label}:</span>
              <span className="font-medium text-[var(--c-blue-dark,#17639B)] normal-case">{selectedColor}</span>
            </h3>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {optionColors.map((color) => {
              const hasStock = variants.some((v: any) => v.color === color && v.stock > 0)
              const variant = variants.find((v: any) => v.color === color)
              const isActive = selectedColor === color

              const hexMap: Record<string, string> = {
                'Soft Pink': '#FFB7B2',
                'Powder Blue': '#A2D2FF',
                'Buttercup Yellow': '#FEF08A',
                'Pastel Yellow': '#FEF08A',
                'Sage Mint': '#A7D7C5',
                'Cloud White': '#FFFFFF',
                'Pure White': '#FFFFFF',
                'Oatmeal Beige': '#D4ECFD',
                'Lavender Mist': '#E0BBE4',
                'Denim Blue': '#1E3A8A',
                'Dusty Rose': '#FDA4AF',
                'Sage Green': '#A7D7C5',
                'Warm Mustard': '#FDE047',
              }
              const colorHex = variant?.colorHex || hexMap[color] || '#D4ECFD'

              return (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  title={color}
                  className={`group relative flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${
                    isActive
                      ? 'border-[var(--c-blue,#1F74B2)] bg-[var(--c-soft,#E3F3FE)] text-[var(--c-navy,#0D4478)] font-bold shadow-xs'
                      : 'border-[var(--c-line,#D4ECFD)] bg-white text-[#55636F] hover:border-[var(--c-blue,#1F74B2)] hover:text-[var(--c-navy,#0D4478)]'
                  } ${!hasStock ? 'opacity-50' : ''}`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: colorHex }}
                  />
                  <span className="text-xs">{color}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Sizes Selector */}
      {showSizes && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--c-navy,#0D4478)] flex items-center gap-1.5">
              <span>{attr1Label}:</span>
              <span className="font-medium text-[var(--c-blue-dark,#17639B)] normal-case">{selectedSize}</span>
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowAssistant(!showAssistant)}
                className="text-xs font-bold text-[var(--c-blue-dark,#17639B)] hover:text-[var(--c-blue-dark,#17639B)] flex items-center gap-1 hover:underline"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Size Assistant</span>
              </button>
              {categoryId && <SizeGuideModal categoryId={categoryId} sizeChartImage={sizeChartImage} />}
            </div>
          </div>

          {/* Inline Interactive Baby Size Assistant */}
          {showAssistant && (
            <div className="p-4 bg-[var(--c-bg,#F8FCFF)] border border-[var(--c-line,#D4ECFD)] rounded-3xl space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-[var(--c-line,#D4ECFD)] pb-2">
                <span className="text-xs font-bold text-[var(--c-navy,#0D4478)] flex items-center gap-1.5">
                  <Baby className="w-4 h-4 text-[var(--c-blue-dark,#17639B)]" /> Mini Bunny Size Calculator
                </span>
                <button
                  type="button"
                  onClick={() => setShowAssistant(false)}
                  className="text-xs text-[#55636F] hover:text-[var(--c-navy,#0D4478)]"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-[#55636F] block mb-1">Baby Age (Months)</label>
                  <input
                    type="number"
                    min="0"
                    max="48"
                    value={assistantAge}
                    onChange={(e) => setAssistantAge(Number(e.target.value))}
                    className="w-full h-8 px-2.5 bg-white border border-[var(--c-line,#D4ECFD)] rounded-xl text-xs font-bold text-[var(--c-navy,#0D4478)] focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#55636F] block mb-1">Baby Weight (kg)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="2"
                    max="25"
                    value={assistantWeight}
                    onChange={(e) => setAssistantWeight(Number(e.target.value))}
                    className="w-full h-8 px-2.5 bg-white border border-[var(--c-line,#D4ECFD)] rounded-xl text-xs font-bold text-[var(--c-navy,#0D4478)] focus:outline-none focus:border-[var(--c-blue,#1F74B2)]"
                  />
                </div>
              </div>

              {calculatedAssistant && (
              <div className="pt-2 flex items-center justify-between bg-white p-3 rounded-2xl border border-[var(--c-line,#D4ECFD)]">
                <div>
                  <span className="text-[11px] text-[#55636F] block">Recommended Size:</span>
                  <span className="text-sm font-extrabold text-[var(--c-blue-dark,#17639B)]">{calculatedAssistant.sizeLabel}</span>
                </div>
                {sizes.includes(calculatedAssistant.sizeCode) && (
                  <button
                    type="button"
                    onClick={() => {
                      pickSize(calculatedAssistant.sizeCode)
                      setShowAssistant(false)
                      toast.success(`Selected recommended size: ${calculatedAssistant.sizeCode}`)
                    }}
                    className="px-3.5 py-1.5 bg-[var(--c-blue,#1F74B2)] hover:bg-[#3B82B8] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1 shadow-xs"
                  >
                    <span>Apply Size</span>
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              )}
            </div>
          )}

          {/* Size Pill Grid */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
            {sizes.map((size) => {
              const specificVariant = variants.find((v: any) => v.size === size && v.color === selectedColor) ?? variants.find((v: any) => v.size === size)
              const hasStock = specificVariant && specificVariant.stock > 0
              const isActive = selectedSize === size

              return (
                <button
                  key={size}
                  onClick={() => pickSize(size)}
                  className={`relative flex flex-col items-center justify-center rounded-2xl border py-2.5 px-2 transition-all ${
                    isActive
                      ? "border-[var(--c-blue,#1F74B2)] bg-[var(--c-blue,#1F74B2)] text-white font-bold shadow-md shadow-[var(--c-blue,#1F74B2)]/20 scale-[1.02]"
                      : "border-[var(--c-line,#D4ECFD)] bg-white text-[var(--c-navy,#0D4478)] hover:border-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-soft,#E3F3FE)]"
                  } ${!hasStock ? "opacity-50" : ""}`}
                >
                  <span className="text-xs">{size}</span>
                  {hasStock && specificVariant.stock <= 5 && (
                    <span className={`text-[11px] font-semibold mt-0.5 ${isActive ? "text-white/80" : "text-[var(--c-pink,#C4336A)]"}`}>
                      {specificVariant.stock} left
                    </span>
                  )}
                  {hasStock && specificVariant.stock > 5 && (
                    <span className={`text-[11px] mt-0.5 ${isActive ? "text-white/80" : "text-[#55636F]"}`}>
                      In Stock
                    </span>
                  )}
                  {!hasStock && (
                    <span className="text-[11px] text-[#55636F]/60 mt-0.5">Sold Out</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Sale / Compare Price Callout */}
      {variantComparePrice && activeVariant && (
        <div className="flex items-center gap-2 pt-1">
          <span className="text-sm text-[#55636F] line-through">৳{variantComparePrice.toLocaleString()}</span>
          <span className="text-xs bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)] font-extrabold px-2.5 py-0.5 rounded-full border border-[var(--c-pink-light,#F3849B)]/20">
            Save {Math.round((1 - Number(activeVariant.price ?? product.price) / variantComparePrice) * 100)}%
          </span>
        </div>
      )}

      {/* Add To Cart & Ordering Actions */}
      <div className="pt-2 space-y-3">
        {/* Low Stock Warning */}
        {isLowStock && (
          <div className="flex items-center gap-2 px-3 py-2 bg-[var(--c-pink-soft,#FFF0F3)] border border-[var(--c-pink-light,#F3849B)]/30 rounded-2xl">
            <span className="w-2 h-2 rounded-full bg-[var(--c-pink-light,#F3849B)] shrink-0 animate-pulse" />
            <p className="text-xs font-semibold text-[var(--c-pink,#C4336A)]">
              Low Stock: Only {stock} pieces left in warehouse!
            </p>
          </div>
        )}

        {/* Add To Cart & Buy Now Buttons */}
        {!isOutOfStock ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Add to Bag (Secondary - Opens Drawer) */}
              <button
                id="add-to-bag-btn"
                type="button"
                onClick={handleAddToCart}
                disabled={!activeVariant || isAdding || isRedirecting}
                className="w-full py-4 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 rounded-2xl border-2 border-[var(--c-blue,#1F74B2)] text-[var(--c-blue-dark,#17639B)] bg-[var(--c-soft,#E3F3FE)] hover:bg-[var(--c-blue,#1F74B2)] hover:text-white shadow-xs hover:shadow-md active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isAdding ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                ) : justAdded ? (
                  <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {!activeVariant
                    ? "Select Option"
                    : isAdding
                    ? "Adding..."
                    : justAdded
                    ? "Added to Bag! 🐰"
                    : "Add to Bag"}
                </span>
              </button>

              {/* Buy Now (Primary - Direct Checkout) */}
              <button
                id="buy-now-btn"
                type="button"
                onClick={handleBuyNow}
                disabled={!activeVariant || isAdding || isRedirecting}
                className="w-full py-4 px-4 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 rounded-2xl bg-[var(--c-pink,#C4336A)] hover:bg-[var(--c-pink-dark,#B52D60)] text-white shadow-md hover:shadow-lg shadow-[var(--c-navy,#0D4478)]/20 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isRedirecting ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin text-amber-300" />
                ) : (
                  <Zap className="w-4 h-4 fill-amber-300 text-amber-300 shrink-0" />
                )}
                <span>
                  {!activeVariant
                    ? "Select Option"
                    : isRedirecting
                    ? "Redirecting to Checkout..."
                    : `Buy Now · ৳${variantEffectivePrice.toLocaleString()}`}
                </span>
              </button>
            </div>

            {/* Direct WhatsApp Ordering */}
            <WhatsAppOrderButton
              productName={product.name}
              size={selectedSize || undefined}
              color={selectedColor || undefined}
              price={variantEffectivePrice}
            />
          </>
        ) : (
          <NotifyMeForm variantId={activeVariant?.id || ""} />
        )}

        {/* Delivery info */}
        {!isOutOfStock && (
          <div className="flex items-center justify-between gap-2 pt-2 text-xs text-[#55636F] px-1">
            <div className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)] shrink-0" />
              <span>Ships {dispatchDay} across Bangladesh</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)] shrink-0" />
              <span>{arrivalDays}</span>
            </div>
          </div>
        )}

        {/* Compare */}
        <button
          type="button"
          onClick={() => {
            toggleCompare({ id: product.id, name: product.name, slug: product.slug, price: Number(product.price), image: product.images?.[0]?.url })
            toast.success(comparing ? "Removed from compare" : "Added to compare", { action: { label: "View compare", onClick: () => window.location.href = "/compare" } })
          }}
          className={`w-full py-2.5 text-xs font-bold uppercase tracking-wider rounded-2xl border transition-all flex items-center justify-center gap-2 ${
            comparing
              ? "border-[var(--c-blue,#1F74B2)] text-[var(--c-blue-dark,#17639B)] bg-[var(--c-soft,#E3F3FE)]"
              : "border-[var(--c-line,#D4ECFD)] text-[#55636F] hover:border-[var(--c-navy,#0D4478)] hover:text-[var(--c-navy,#0D4478)] bg-white"
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" />
          <span>{comparing ? "In Comparison" : "Compare Product"}</span>
        </button>
      </div>
    </div>
  )
}
