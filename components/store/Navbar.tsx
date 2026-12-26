"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search, Heart, User, Menu, X, Zap, ChevronDown, Sparkles, Gift, Baby, Package, Flame } from "lucide-react"
import { useState, useEffect } from "react"
import { useCartStore } from "@/store/useCartStore"
import { useWishlistStore } from "@/store/useWishlistStore"
import CartDrawer from "@/components/store/CartDrawer"
import { AGE_BANDS } from "@/lib/babyAge"
import SearchModal from "@/components/store/SearchModal"
import BunnyLogo from "@/components/store/BunnyLogo"
import ChildSwitcher from "@/components/store/ChildSwitcher"

type NavCategory = {
  id: string
  name: string
  slug: string
  children?: { id: string; name: string; slug: string }[]
}

type NavFlashSale = {
  name: string
  discountType: string
  discountValue: number
  endsAt: string
}

function useCountdown(endsAt: string) {
  const [label, setLabel] = useState("")
  useEffect(() => {
    const tick = () => {
      const diff = new Date(endsAt).getTime() - Date.now()
      if (diff <= 0) {
        setLabel("")
        return
      }
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      const pad = (n: number) => String(n).padStart(2, "0")
      setLabel(`${pad(h)}:${pad(m)}:${pad(s)}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])
  return label
}

export default function Navbar({
  freeShippingThreshold = null,
  storeName = "Mini Bunny",
  storeTagline = "Quality is our main priority",
  categories = [],
  activeFlashSale = null,
  topBar,
}: {
  freeShippingThreshold?: number | null
  storeName?: string
  storeTagline?: string
  categories?: NavCategory[]
  activeFlashSale?: NavFlashSale | null
  topBar?: { text: string; show: string }
}) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [catDropdownOpen, setCatDropdownOpen] = useState(false)
  const [ageDropdownOpen, setAgeDropdownOpen] = useState(false)

  // Automatically close mobile menu when navigating to a new page
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const itemCount = useCartStore((s) => s.items.reduce((acc, i) => acc + i.quantity, 0))
  const wishlistCount = useWishlistStore((s) => s.items.length)
  const flashCountdown = useCountdown(activeFlashSale?.endsAt || "")
  const flashLabel = activeFlashSale
    ? activeFlashSale.discountType === "PERCENTAGE"
      ? `${activeFlashSale.discountValue}% off`
      : `৳${activeFlashSale.discountValue} off`
    : ""

  return (
    <>
      {/* Announcement Bar */}
      {topBar?.show !== "Hide" && (
        <div
          className={`text-white text-center py-2 text-xs md:text-sm font-medium tracking-wide overflow-hidden transition-colors ${
            activeFlashSale && flashCountdown ? "bg-[var(--c-pink,#C4336A)]" : "bg-[var(--c-navy,#0D4478)]"
          }`}
        >
          {activeFlashSale && flashCountdown ? (
            <p className="flex items-center justify-center gap-2 flex-wrap">
              <Zap className="w-3 h-3 inline shrink-0" />
              <span>
                {activeFlashSale.name} — {flashLabel} sitewide!
              </span>
              <span className="font-mono bg-white/20 px-2 py-0.5 rounded text-[11px] font-bold">
                Ends in {flashCountdown}
              </span>
              <Zap className="w-3 h-3 inline shrink-0" />
            </p>
          ) : topBar?.text.trim() ? (
            <p>{topBar.text}</p>
          ) : freeShippingThreshold ? (
            <p className="flex items-center justify-center gap-2">
              <span>Free delivery across Bangladesh on orders above ৳{freeShippingThreshold.toLocaleString()}</span>
              <span className="hidden sm:inline">🚚</span>
            </p>
          ) : (
            <p>Hygienic sterile packing · 7-Day size exchange · Made with Love</p>
          )}
        </div>
      )}

      {/* Main Header */}
      <header className="sticky top-0 z-50 w-full border-b border-[var(--c-line,#D4ECFD)] bg-white/95 backdrop-blur-md">
        <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 md:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              className="xl:hidden p-2 -ml-1.5 text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] transition-colors shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link href="/" className="inline-flex items-center shrink-0">
              <BunnyLogo showTagline={false} />
            </Link>
          </div>

          {/* Desktop Navigation Menu (Shown on screens >= 1280px) */}
          <nav className="hidden xl:flex items-center gap-4 2xl:gap-5 mx-2 min-w-0">
            <Link
              href="/"
              className="text-sm font-bold text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] transition-colors whitespace-nowrap"
            >
              Home
            </Link>

            {/* Categories & Subcategories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatDropdownOpen(true)}
              onMouseLeave={() => setCatDropdownOpen(false)}
            >
              <button
                type="button"
                className={`text-sm font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 py-2 ${
                  catDropdownOpen ? "text-[var(--c-blue-dark,#17639B)]" : "text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)]"
                }`}
              >
                <span>Categories</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${catDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Mega Dropdown Panel */}
              {catDropdownOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-[820px] max-w-[95vw] animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="bg-white border border-[var(--c-line,#D4ECFD)] rounded-3xl shadow-2xl p-6 overflow-hidden max-h-[85vh] overflow-y-auto">
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--c-line,#D4ECFD)]">
                      <span className="text-xs font-bold text-[var(--c-blue-dark,#17639B)] uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> All 9 Mini Bunny Departments
                      </span>
                      <Link
                        href="/shop"
                        className="text-xs font-bold text-[#55636F] hover:text-[var(--c-blue-dark,#17639B)] transition-colors"
                      >
                        View All Products →
                      </Link>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      {categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="p-3 rounded-2xl bg-[var(--c-bg,#F8FCFF)] hover:bg-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] transition-colors group flex flex-col justify-between"
                        >
                          <div>
                            <Link
                              href={`/shop?category=${cat.slug}`}
                              className="font-bold text-xs sm:text-sm text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-blue-dark,#17639B)] flex items-center justify-between"
                            >
                              <span className="truncate">{cat.name}</span>
                              <span className="text-xs text-[#55636F] group-hover:translate-x-0.5 transition-transform">→</span>
                            </Link>

                            {/* Subcategories */}
                            {cat.children && cat.children.length > 0 && (
                              <div className="mt-2 pt-1.5 border-t border-[var(--c-line,#D4ECFD)]/70 flex flex-wrap gap-1">
                                {cat.children.slice(0, 3).map((sub) => (
                                  <Link
                                    key={sub.id}
                                    href={`/shop?category=${sub.slug}`}
                                    className="text-[11px] font-medium bg-white hover:bg-[var(--c-blue,#1F74B2)] hover:text-white text-[#55636F] px-2 py-0.5 rounded-md border border-[var(--c-line,#D4ECFD)] transition-colors"
                                  >
                                    {sub.name}
                                  </Link>
                                ))}
                                {cat.children.length > 3 && (
                                  <Link
                                    href={`/shop?category=${cat.slug}`}
                                    className="text-[11px] font-bold text-[var(--c-blue-dark,#17639B)] hover:underline px-1 py-0.5"
                                  >
                                    +{cat.children.length - 3} more
                                  </Link>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Shop by Age Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setAgeDropdownOpen(true)}
              onMouseLeave={() => setAgeDropdownOpen(false)}
            >
              <button
                type="button"
                className={`text-sm font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 py-2 ${
                  ageDropdownOpen ? "text-[var(--c-blue-dark,#17639B)]" : "text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)]"
                }`}
              >
                <span>Shop by Age</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${ageDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {ageDropdownOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-72 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="bg-white border border-[var(--c-line,#D4ECFD)] rounded-2xl shadow-xl p-3 space-y-1">
                    <div className="px-3 py-1.5 border-b border-[var(--c-line,#D4ECFD)] mb-1">
                      <span className="text-[11px] font-bold text-[var(--c-blue-dark,#17639B)] uppercase tracking-wider flex items-center gap-1">
                        <Baby className="w-3 h-3" /> Growth Milestones
                      </span>
                    </div>
                    {AGE_BANDS.map((age) => (
                      <Link
                        key={age.code}
                        href={`/shop-by-age?age=${age.code}`}
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-xs hover:bg-[var(--c-soft,#E3F3FE)] transition-colors group"
                      >
                        <span className="font-bold text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-blue-dark,#17639B)]">{age.label}</span>
                      </Link>
                    ))}
                    <Link
                      href="/shop-by-age"
                      className="block px-3 py-2 mt-1 border-t border-[var(--c-line,#D4ECFD)] text-xs font-bold text-[var(--c-blue-dark,#17639B)] hover:underline"
                    >
                      Picks for your baby&apos;s age
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/shop"
              className="text-sm font-bold text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] transition-colors whitespace-nowrap"
            >
              All Products
            </Link>

            <Link
              href="/bundles"
              className="text-sm font-bold text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] transition-colors whitespace-nowrap flex items-center gap-1.5"
            >
              <Package className="w-3.5 h-3.5 text-[var(--c-blue-dark,#17639B)]" />
              <span>Bundles</span>
            </Link>

            <Link
              href="/gifts"
              className="text-sm font-bold text-[var(--c-navy,#0D4478)] hover:text-[var(--c-pink,#C4336A)] transition-colors whitespace-nowrap flex items-center gap-1.5"
            >
              <Gift className="w-3.5 h-3.5 text-[var(--c-pink,#C4336A)]" />
              <span>Gifts</span>
              <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)] font-bold">New</span>
            </Link>

            <Link
              href="/shop?sale=true"
              className="text-sm font-bold text-[var(--c-pink,#C4336A)] hover:text-[var(--c-pink,#C4336A)] transition-colors whitespace-nowrap flex items-center gap-1"
            >
              <Flame className="w-3.5 h-3.5 fill-current" />
              <span>Sale</span>
            </Link>
          </nav>

          {/* User, Child Switcher & Cart Icons */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {/* Child / Baby Profile Quick Switcher (Desktop XL only) */}
            <div className="hidden xl:block"><ChildSwitcher compact /></div>

            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 sm:p-2.5 text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] hover:bg-gray-50 rounded-xl transition-colors shrink-0"
              aria-label="Search products"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href="/wishlist"
              className="p-2.5 hidden xl:flex relative text-[var(--c-navy,#0D4478)] hover:text-[var(--c-pink,#C4336A)] hover:bg-pink-50/50 rounded-xl transition-colors shrink-0"
              aria-label="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute 1 top-1.5 right-1.5 bg-[var(--c-pink,#C4336A)] text-white text-[11px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              className="p-2.5 hidden xl:flex text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] hover:bg-gray-50 rounded-xl transition-colors shrink-0"
              aria-label="Parent Account & Profile"
            >
              <User className="w-5 h-5" />
            </Link>

            <div className="shrink-0">
              <CartDrawer itemCount={itemCount} freeShippingThreshold={freeShippingThreshold} />
            </div>
          </div>
        </div>
      </header>

      {/* Search Modal */}
      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/60 xl:hidden animate-in fade-in duration-200"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-white p-6 flex flex-col gap-6 overflow-y-auto overscroll-contain animate-in slide-in-from-left duration-200"
            style={{ paddingBottom: "max(7rem, calc(env(safe-area-inset-bottom, 0px) + 6rem))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--c-line,#D4ECFD)] pb-4">
              <Link href="/" onClick={() => setMobileOpen(false)} className="inline-flex items-center">
                <BunnyLogo showTagline={false} />
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Mobile Child Switcher */}
            <div className="pt-1">
              <ChildSwitcher className="w-full justify-between" />
            </div>

            <nav className="flex flex-col gap-4 text-sm font-semibold">
              <Link
                href="/"
                prefetch={false}
                onClick={() => setMobileOpen(false)}
                className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] py-1.5"
              >
                Home
              </Link>
              <Link
                href="/shop"
                prefetch={false}
                onClick={() => setMobileOpen(false)}
                className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] py-1.5"
              >
                All Products
              </Link>

              {/* Categories with Subcategories Accordion */}
              <div className="space-y-2 pt-2 border-t border-[var(--c-line,#D4ECFD)]">
                <span className="text-[11px] font-bold text-[var(--c-blue-dark,#17639B)] uppercase tracking-wider block mb-1">
                  Categories
                </span>
                {categories.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <Link
                      href={`/shop?category=${cat.slug}`}
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] block font-bold py-1"
                    >
                      {cat.name}
                    </Link>
                    {cat.children && cat.children.length > 0 && (
                      <div className="pl-3 space-y-1 border-l-2 border-[var(--c-soft,#E3F3FE)]">
                        {cat.children.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/shop?category=${sub.slug}`}
                            prefetch={false}
                            onClick={() => setMobileOpen(false)}
                            className="text-xs text-[#55636F] hover:text-[var(--c-blue-dark,#17639B)] block py-0.5"
                          >
                            ↳ {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Shop By Age Group */}
              <div className="space-y-1.5 pt-3 border-t border-[var(--c-line,#D4ECFD)]">
                <span className="text-[11px] font-bold text-[var(--c-blue-dark,#17639B)] uppercase tracking-wider block mb-1">
                  Shop by Age
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {AGE_BANDS.map((age) => (
                    <Link
                      key={age.code}
                      href={`/shop-by-age?age=${age.code}`}
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className="text-xs text-[var(--c-navy,#0D4478)] bg-[var(--c-bg,#F8FCFF)] p-2 rounded-xl text-center hover:bg-[var(--c-soft,#E3F3FE)] font-medium"
                    >
                      {age.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Direct Links */}
              <div className="space-y-2 pt-3 border-t border-[var(--c-line,#D4ECFD)]">
                <Link
                  href="/bundles"
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] flex items-center justify-between py-1"
                >
                  <span>Bundles & Kits</span>
                  <Package className="w-4 h-4 text-[var(--c-blue-dark,#17639B)]" />
                </Link>
                <Link href="/shop-by-age" prefetch={false} onClick={() => setMobileOpen(false)} className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] py-1">
                  Shop by Age
                </Link>
                <Link
                  href="/gifts"
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-pink,#C4336A)] flex items-center justify-between py-1"
                >
                  <div className="flex items-center gap-2">
                    <span>Gifts</span>
                    <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)] font-bold">
                      New
                    </span>
                  </div>
                  <Gift className="w-4 h-4 text-[var(--c-pink,#C4336A)]" />
                </Link>
                <Link
                  href="/shop?sale=true"
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className="text-[var(--c-pink,#C4336A)] font-bold flex items-center justify-between py-1"
                >
                  <span>Special Offers & Sale</span>
                  <Flame className="w-4 h-4 fill-current" />
                </Link>
                <Link
                  href="/account"
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className="text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] flex items-center justify-between py-1"
                >
                  <span>Parent Profile & Orders</span>
                  <User className="w-4 h-4 text-gray-500" />
                </Link>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  )
}
