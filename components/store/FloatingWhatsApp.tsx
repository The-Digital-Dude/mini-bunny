"use client"

import { MessageCircle, X, Sparkles, Baby, Gift, ShoppingBag, Truck } from "lucide-react"
import { useState } from "react"
import { usePathname } from "next/navigation"
import { buildWaLink } from "@/lib/whatsapp"
import { useStoreInfo } from "./StoreInfo"
import { BunnyIcon } from "./BunnyLogo"
import { useParentProfile } from "@/hooks/useParentProfile"

export default function FloatingWhatsApp() {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()
  // product pages already have an in-page WhatsApp order button + sticky bar; avoid overlap on phones
  const hideOnMobile = /^\/shop\/[^/]+/.test(pathname || "") || pathname === "/cart" || pathname === "/checkout"
  const { activeChild } = useParentProfile()
  const { whatsapp, chat } = useStoreInfo()

  const handleChat = (initialMessage: string) => {
    const link = buildWaLink(whatsapp, initialMessage)
    window.open(link, "_blank", "noopener,noreferrer")
    setIsOpen(false)
  }

  if (!whatsapp) return null

  const baby = activeChild?.babyName ? `my baby ${activeChild.babyName} (${activeChild.recommendedSize || "0-3M"})` : "my baby"
  const icons = [Baby, Gift, ShoppingBag, Truck]

  return (
    <div className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-4 sm:right-6 z-40 flex-col items-end gap-3 print:hidden ${hideOnMobile ? "hidden md:flex" : "flex"}`}>
      {/* Popover Bubble */}
      {isOpen && (
        <div className="w-84 max-w-[92vw] max-h-[calc(100vh-9rem)] bg-white rounded-3xl border border-[var(--c-line,#D4ECFD)] shadow-2xl overflow-hidden flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0F7A45] to-[#075E54] p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-xs">
                <BunnyIcon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-heading font-black text-sm">{chat.name}</p>
                <p className="text-[11px] text-white/90 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {chat.tagline}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white p-1.5 hover:bg-white/10 rounded-full transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="p-4 space-y-3 bg-[var(--c-bg,#F8FCFF)]/70 text-xs overflow-y-auto">
            <div className="p-3 bg-white rounded-2xl border border-[var(--c-line,#D4ECFD)] shadow-xs text-[var(--c-navy,#0D4478)] space-y-1">
              <p className="font-bold">{chat.greetingTitle}</p>
              <p className="text-[11px] text-[#55636F] leading-relaxed">{chat.greeting}</p>
            </div>

            <div className="space-y-1.5 pt-1">
              {chat.actions.filter((a) => a.title && a.message).map((action, i) => {
                const Icon = icons[i % icons.length]
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleChat(action.message.replaceAll("{baby}", baby))}
                    className="w-full text-left p-2.5 bg-white hover:bg-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-blue,#1F74B2)] rounded-2xl text-[11px] font-bold text-[var(--c-navy,#0D4478)] transition-all flex items-center gap-2.5 shadow-2xs"
                  >
                    <div className="w-7 h-7 rounded-xl bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate">{action.title}</p>
                      <p className="text-[11px] text-[#55636F] font-normal">{action.note}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Floating Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group relative flex items-center gap-2.5 px-4 py-3.5 bg-[#25D366] hover:bg-[#1EBE5D] text-[var(--c-navy-dark,#083158)] rounded-full shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="w-5 h-5 fill-white" />
        <span className="hidden sm:inline font-bold text-xs tracking-wide">
          {chat.button}
        </span>
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-[var(--c-pink-light,#F3849B)] border-2 border-white rounded-full animate-ping" />
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-[var(--c-pink-light,#F3849B)] border-2 border-white rounded-full" />
      </button>
    </div>
  )
}
