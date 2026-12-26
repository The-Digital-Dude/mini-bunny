"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Sparkles, ShoppingBag } from "lucide-react"
import ProductCard from "./ProductCard"

type Product = {
  id: string
  name: string
  slug: string
  price: number
  comparePrice: number | null
  images: { url: string }[]
  category: { name: string; slug?: string } | null
  variants: { size: string; color: string; stock: number }[]
  ages?: string[]
}


export default function HomeAgeFilter({ products, ages, counts, total }: { products: Product[]; ages: { code: string; label: string; note: string }[]; counts: Record<string, number>; total: number }) {
  const AGE_TABS = ages.map((a) => ({ code: a.code, label: a.label, desc: a.note, icon: "" }))
  const [activeCode, setActiveCode] = useState(ages[0]?.code ?? "")

  if (!AGE_TABS.length) return null
  const currentTab = AGE_TABS.find((t) => t.code === activeCode) || AGE_TABS[0]

  const filteredProducts = products.filter((p) => p.ages?.includes(activeCode))

  const displayed = filteredProducts.length > 0 ? filteredProducts.slice(0, 4) : products.slice(0, 4)

  return (
    <div className="space-y-8">
      {/* Age Stage Tabs */}
      <div className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {AGE_TABS.map((tab) => {
          const isActive = tab.code === activeCode
          return (
            <button
              key={tab.code}
              type="button"
              onClick={() => setActiveCode(tab.code)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? "bg-[var(--c-blue,#1F74B2)] text-white shadow-md shadow-[var(--c-blue,#1F74B2)]/20 scale-105"
                  : "bg-white text-[var(--c-navy,#0D4478)] border border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-soft,#E3F3FE)]"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Selected Stage Banner */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl bg-white border border-[var(--c-line,#D4ECFD)] shadow-xs gap-3">
        <div className="text-center sm:text-left">
          <p className="text-xs font-bold text-[var(--c-blue-dark,#17639B)] uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Stage: {currentTab.label}
          </p>
          <p className="text-xs text-[#55636F] mt-0.5">{currentTab.desc}</p>
        </div>
        <Link
          href={`/shop-by-age?age=${activeCode}`}
          className="text-xs font-bold text-[var(--c-navy,#0D4478)] hover:text-[var(--c-blue-dark,#17639B)] flex items-center gap-1 transition-colors shrink-0"
        >
          <span>View All {currentTab.label} ({counts[activeCode] || total} items)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 animate-in fade-in duration-300">
        {displayed.map((product) => (
          <ProductCard key={product.id} product={product as any} />
        ))}
      </div>
    </div>
  )
}
