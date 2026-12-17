"use client"

import { useState } from "react"
import { useCartStore } from "@/store/useCartStore"
import { useStoreInfo } from "./StoreInfo"
import { Gift, Heart, Sparkles, Check, Smile } from "lucide-react"

export default function GiftOptions({
  charge: chargeProp,
  compact = false,
}: {
  charge?: number
  compact?: boolean
}) {
  const { isGiftWrapped, giftMessage, setGiftWrap, setGiftMessage } = useCartStore()
  const [openMessageInput, setOpenMessageInput] = useState(isGiftWrapped)

  const { giftWrap } = useStoreInfo()
  const charge = chargeProp ?? giftWrap.charge
  const quickMessages = giftWrap.messages

  const toggleWrap = (checked: boolean) => {
    setGiftWrap(checked)
    setOpenMessageInput(checked)
  }

  if (!giftWrap.enabled) return null

  return (
    <div className={`rounded-3xl border transition-all ${
      isGiftWrapped
        ? "bg-gradient-to-r from-[#FFF0F3]/70 to-[#F3FAFF]/80 border-[#F3849B]/40 shadow-sm"
        : "bg-[#F8FCFF] border-[#D4ECFD]"
    } ${compact ? "p-4" : "p-6"}`}>
      
      {/* Checkbox Header */}
      <div className="flex items-start justify-between gap-3">
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isGiftWrapped}
            onChange={(e) => toggleWrap(e.target.checked)}
            className="mt-1 w-4 h-4 rounded accent-[#F3849B] cursor-pointer"
          />
          <div>
            <span className="font-heading font-extrabold text-sm text-[#0D4478] flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-[#C4336A]" />
              Gift wrap
            </span>
            {giftWrap.text && <p className="text-xs text-[#55636F] mt-0.5">{giftWrap.text}</p>}
          </div>
        </label>
        <span className="font-mono text-xs font-black px-2.5 py-1 rounded-full bg-white border border-[#D4ECFD] text-[#C4336A] shrink-0">
          +৳{charge}
        </span>
      </div>

      {/* Gift Message Card Editor */}
      {isGiftWrapped && (
        <div className="mt-4 pt-4 border-t border-[#FFCCD5]/60 space-y-3 animate-in fade-in duration-300">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#0D4478] flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-[#C4336A] fill-[#F3849B]" /> Handwritten Greeting Note
            </span>
            <span className="text-[11px] text-[#55636F]">{giftMessage.length}/180</span>
          </div>

          <textarea
            rows={2}
            maxLength={180}
            placeholder="Write your heartfelt note to the parents / baby..."
            value={giftMessage}
            onChange={(e) => setGiftMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-white border border-[#D4ECFD] focus:border-[#F3849B] rounded-2xl text-xs text-[#0D4478] focus:outline-none transition-all placeholder:text-[#55636F]/60"
          />

          {/* Quick Message Suggestions */}
          {quickMessages.length > 0 && <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-[#55636F] uppercase tracking-wider">Quick Suggestions:</span>
            <div className="flex flex-wrap gap-1.5">
              {quickMessages.map((msg, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setGiftMessage(msg)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-[#D4ECFD] hover:border-[#F3849B] text-[#55636F] hover:text-[#0D4478] transition-colors"
                >
                  {msg}
                </button>
              ))}
            </div>
          </div>}
        </div>
      )}
    </div>
  )
}
