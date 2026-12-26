"use client"

import { useCartStore } from "@/store/useCartStore"
import { Trash2, Minus, Plus, ShoppingBag, ShieldCheck, ArrowRight, Truck } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useState, useEffect } from "react"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"

export default function CartPage() {
  const { items, removeItem, updateQuantity } = useCartStore()
  const [coupon, setCoupon] = useState("")
  const [couponDiscount, setCouponDiscount] = useState(0)
  const [appliedCode, setAppliedCode] = useState("")
  const [couponLoading, setCouponLoading] = useState(false)
  const [useLoyalty, setUseLoyalty] = useState(false)
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number | null>(null)
  const [autoDiscount, setAutoDiscount] = useState<{ name: string; savingAmount: number; discountPct: number } | null>(null)

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.free_shipping_above) setFreeShippingThreshold(Number(d.free_shipping_above))
      })
      .catch(() => {})
  }, [])

  const subtotal = items.reduce((acc, item) => acc + (item.price * item.quantity), 0)

  // Re-check auto discounts whenever cart changes
  useEffect(() => {
    if (!items.length) { setAutoDiscount(null); return }
    fetch("/api/store/auto-discount", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({
          variantId: i.variantId, productId: i.productId, quantity: i.quantity, price: i.price,
        })),
        subtotal,
      }),
    })
      .then((r) => r.json())
      .then((d) => setAutoDiscount(d.discount || null))
      .catch(() => {})
  }, [items.length, subtotal])

  const loyaltyPoints = 0 // Fetched at checkout when user is authenticated
  const loyaltyValue = useLoyalty ? Math.min(loyaltyPoints * 0.1, subtotal * 0.2) : 0
  const autoDiscountAmount = autoDiscount?.savingAmount || 0
  const finalTotal = subtotal - loyaltyValue - couponDiscount - autoDiscountAmount

  const remainingForFreeShipping = freeShippingThreshold ? Math.max(0, freeShippingThreshold - subtotal) : 0
  const freeShippingProgress = freeShippingThreshold ? Math.min(100, (subtotal / freeShippingThreshold) * 100) : 0

  async function handleApplyCoupon() {
    if (!coupon.trim()) return
    setCouponLoading(true)
    try {
      const res = await fetch("/api/store/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: coupon.trim(), subtotal }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Invalid coupon")
        setCouponDiscount(0)
        setAppliedCode("")
      } else {
        setCouponDiscount(data.discount)
        setAppliedCode(data.code)
        toast.success(`Coupon applied! You save ৳${data.discount.toLocaleString()}`)
      }
    } catch {
      toast.error("Failed to apply coupon")
    } finally {
      setCouponLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 md:py-32 flex flex-col items-center justify-center text-center">
        <div className="w-24 h-24 rounded-full bg-bunny-muted flex items-center justify-center text-bunny-border mb-8">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-bunny-navy mb-4">Your Bag is Empty</h1>
        <p className="text-bunny-text-muted max-w-md mb-8">
          Looks like you haven't added anything to your bag yet. Let's get you started with our latest arrivals.
        </p>
        <Link href="/shop">
          <button className="px-8 py-4 bg-[var(--c-pink,#C4336A)] text-white font-bold uppercase tracking-widest rounded-full hover:bg-[var(--c-pink-dark,#B52D60)] hover:shadow-lg hover:shadow-bunny-blue/20 transition-all duration-300">
            Shop New Arrivals
          </button>
        </Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 md:py-16 overflow-x-clip">
      <h1 className="text-4xl md:text-5xl font-heading font-bold text-bunny-navy mb-2">Your Bag</h1>
      <p className="text-sm text-bunny-text-muted mb-8 uppercase tracking-widest font-medium">{items.length} Items</p>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
        
        {/* Cart Items */}
        <div className="lg:w-2/3 space-y-8">
          {items.map((item) => (
            <div key={item.id} className="flex gap-3 sm:gap-6 border-b border-bunny-border pb-6 sm:pb-8">
              <Link href={`/shop/${item.productSlug}`} className="relative w-24 sm:w-32 md:w-40 aspect-[3/4] self-start shrink-0 bg-bunny-muted rounded-md overflow-hidden block">
                <Image src={item.image || "/placeholder.jpg"} alt={item.name} fill sizes="160px" className="object-cover" />
              </Link>
              
              <div className="flex-1 min-w-0 flex flex-col justify-between sm:py-2">
                <div className="flex flex-col md:flex-row md:justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-base md:text-xl line-clamp-2 break-words hover:text-bunny-blue transition-colors">
                      <Link href={`/shop/${item.productSlug}`}>{item.name}</Link>
                    </h3>
                    {item.color && item.color !== "Default" && <p className="text-sm text-bunny-text-muted mt-2">Color: {item.color}</p>}
                    {item.size && item.size !== "One Size" && <p className="text-sm text-bunny-text-muted mt-1">Size: {item.size}</p>}
                  </div>
                  <p className="font-mono font-bold text-lg">৳{(item.price * item.quantity).toLocaleString()}</p>
                </div>
                
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mt-3 sm:mt-6">
                  <div className="flex items-center border border-bunny-border rounded-full overflow-hidden">
                    <button 
                      aria-label="Decrease quantity"
                      className="px-3 sm:px-4 py-2.5 text-bunny-text-muted hover:bg-bunny-muted hover:text-bunny-navy transition-colors"
                      onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button 
                      className="px-3 sm:px-4 py-2.5 text-bunny-text-muted hover:bg-bunny-muted hover:text-bunny-navy transition-colors"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <button 
                    onClick={() => removeItem(item.id)} 
                    className="text-sm text-bunny-text-muted underline underline-offset-4 hover:text-bunny-error transition-colors flex items-center gap-1 py-2"
                  >
                    <Trash2 className="w-4 h-4" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:w-1/3">
          <div className="bg-bunny-surface border border-bunny-border rounded-2xl p-5 md:p-8 lg:sticky lg:top-24">
            <h2 className="text-2xl font-heading font-bold mb-6">Order Summary</h2>

            {freeShippingThreshold !== null && (
              <div className="mb-6 p-4 rounded-lg bg-bunny-muted/30 border border-bunny-border">
                {remainingForFreeShipping > 0 ? (
                  <p className="text-xs text-bunny-text-muted mb-2 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-bunny-blue" />
                    Add <span className="font-bold text-bunny-navy">৳{remainingForFreeShipping.toLocaleString()}</span> more for free shipping
                  </p>
                ) : (
                  <p className="text-xs text-bunny-success font-bold mb-2 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> You've unlocked free shipping!
                  </p>
                )}
                <div className="h-1.5 w-full bg-bunny-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-bunny-blue transition-all duration-500 rounded-full"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-4 mb-6">
              <div className="flex items-center gap-2 border border-bunny-border rounded-lg bg-bunny-muted/30 p-1">
                <input
                  type="text"
                  placeholder="Promo Code"
                  value={coupon}
                  onChange={(e) => { setCoupon(e.target.value); if (appliedCode) { setCouponDiscount(0); setAppliedCode("") } }}
                  className="flex-1 min-w-0 bg-transparent px-3 text-base sm:text-sm focus:outline-none placeholder:text-bunny-text-muted"
                />
                <button
                  onClick={handleApplyCoupon}
                  disabled={couponLoading || !coupon.trim()}
                  className="bg-bunny-navy text-white text-xs font-bold uppercase tracking-widest px-4 py-3 rounded-md hover:bg-bunny-blue transition-colors disabled:opacity-50"
                >
                  {couponLoading ? "..." : appliedCode ? "Applied" : "Apply"}
                </button>
              </div>
              
              <div className="flex items-center justify-between border border-bunny-border rounded-lg bg-bunny-muted/30 p-4">
                <div>
                  <p className="text-sm font-bold">Use Mini Bunny Club Points</p>
                  <p className="text-xs text-bunny-text-muted mt-1">Available: {loyaltyPoints} (৳{(loyaltyPoints * 0.1).toLocaleString()})</p>
                </div>
                <Switch checked={useLoyalty} onCheckedChange={setUseLoyalty} />
              </div>
            </div>

            <div className="space-y-4 text-sm mb-6 border-b border-bunny-border pb-6">
              <div className="flex justify-between">
                <span className="text-bunny-text-muted">Subtotal</span>
                <span className="font-mono">৳{subtotal.toLocaleString()}</span>
              </div>
              {autoDiscount && autoDiscountAmount > 0 && (
                <div className="flex justify-between text-bunny-success font-medium">
                  <span className="flex items-center gap-1">
                    <span className="text-xs">🎉</span> {autoDiscount.name}
                  </span>
                  <span className="font-mono">-৳{autoDiscountAmount.toLocaleString()}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-bunny-success font-medium">
                  <span>Coupon ({appliedCode})</span>
                  <span className="font-mono">-৳{couponDiscount.toLocaleString()}</span>
                </div>
              )}
              {useLoyalty && (
                <div className="flex justify-between text-bunny-success font-medium">
                  <span>Loyalty Discount</span>
                  <span className="font-mono">-৳{loyaltyValue.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-bunny-text-muted">Shipping</span>
                <span className="font-mono">{(freeShippingThreshold && subtotal >= freeShippingThreshold) ? "Free" : "Calculated at checkout"}</span>
              </div>
            </div>

            <div className="flex justify-between items-center mb-8">
              <span className="text-xl font-bold">Total</span>
              <span className="font-mono text-2xl font-bold">৳{finalTotal.toLocaleString()}</span>
            </div>

            <Link href="/checkout" className="block w-full">
              <button className="w-full py-4 bg-bunny-navy text-white font-bold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-bunny-blue hover:shadow-lg hover:shadow-bunny-blue/20 transition-all duration-300 rounded-full">
                Checkout <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            
            <div className="mt-6 pt-6 border-t border-bunny-border flex items-center justify-center gap-2 text-xs text-bunny-text-muted">
              <ShieldCheck className="w-4 h-4" /> Secure SSL Encrypted Checkout
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
