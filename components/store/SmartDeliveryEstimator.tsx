"use client"

import { useStoreInfo } from "./StoreInfo"
import { Truck, ShieldCheck, Sparkles, CheckCircle2, RotateCcw } from "lucide-react"

export default function SmartDeliveryEstimator({
  subtotal = 0,
  freeShippingThreshold = 2000,
  className = "",
}: {
  subtotal?: number
  freeShippingThreshold?: number
  className?: string
}) {
  const { deliveryDhaka, deliveryOutside } = useStoreInfo()

  const isFreeUnlocked = subtotal >= freeShippingThreshold
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal)
  const progressPercent = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))

  return (
    <div className={`p-4 rounded-2xl bg-gradient-to-br from-[var(--c-bg,#F8FCFF)] via-white to-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] shadow-xs space-y-3.5 ${className}`}>
      {/* Free Shipping Progress Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[var(--c-navy,#0D4478)] flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-[var(--c-blue-dark,#17639B)]" />
            {isFreeUnlocked ? (
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> Free Delivery Unlocked!
              </span>
            ) : (
              <span>
                Add <span className="font-mono text-[var(--c-pink,#C4336A)] font-black">৳{remainingForFree.toLocaleString()}</span> more for Free Delivery
              </span>
            )}
          </span>
          <span className="font-mono text-[11px] font-bold text-[#55636F]">{progressPercent}%</span>
        </div>

        <div className="w-full h-2 bg-[var(--c-line,#D4ECFD)]/60 rounded-full overflow-hidden p-0.5">
          <div
            className="h-full bg-gradient-to-r from-[var(--c-blue,#1F74B2)] via-[#74B3CE] to-[var(--c-pink-light,#F3849B)] rounded-full transition-all duration-500 shadow-2xs"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Timeline Estimates Grid */}
      <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[var(--c-line,#D4ECFD)]/70">
        <div className="space-y-0.5">
          <span className="text-[#55636F] block">Inside Dhaka:</span>
          <p className="font-bold text-[var(--c-navy,#0D4478)]">{deliveryDhaka}</p>
        </div>
        <div className="space-y-0.5">
          <span className="text-[#55636F] block">Outside Dhaka:</span>
          <p className="font-bold text-[var(--c-navy,#0D4478)]">{deliveryOutside}</p>
        </div>
      </div>

      {/* Trust Badges */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--c-line,#D4ECFD)]/60 text-[11px] text-[#55636F] font-medium">
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Sterile Packed
        </span>
        <span className="flex items-center gap-1">
          <RotateCcw className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)]" /> 7-Day Size Exchange
        </span>
        <span className="flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--c-pink,#C4336A)]" /> 100% Baby Safe
        </span>
      </div>
    </div>
  )
}
