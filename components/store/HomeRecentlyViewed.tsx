"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Viewed = { id: string; name: string; slug: string; price: number; image?: string }

const STORAGE_KEY = "minibunny_recently_viewed"

export default function HomeRecentlyViewed() {
  const [items, setItems] = useState<Viewed[]>([])
  const rowRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      setItems(raw ? JSON.parse(raw) : [])
    } catch {}
  }, [])

  if (items.length === 0) return null

  const scroll = (dir: number) =>
    rowRef.current?.scrollBy({ left: dir * rowRef.current.clientWidth * 0.8, behavior: "smooth" })

  return (
    <section className="container mx-auto pt-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg md:text-xl font-heading font-black text-[var(--c-navy,#0D4478)]">Recently viewed</h2>
        <div className="hidden sm:flex gap-1.5">
          <button onClick={() => scroll(-1)} aria-label="Scroll left" className="w-8 h-8 rounded-full border border-[var(--c-line,#D4ECFD)] bg-white flex items-center justify-center hover:border-[#4A8DB7]">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Scroll right" className="w-8 h-8 rounded-full border border-[var(--c-line,#D4ECFD)] bg-white flex items-center justify-center hover:border-[#4A8DB7]">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div ref={rowRef} className="flex gap-3 md:gap-4 overflow-x-auto snap-x scrollbar-none pb-1">
        {items.map((p) => (
          <Link
            key={p.id}
            href={`/shop/${p.slug}`}
            className="group relative shrink-0 snap-start w-[42%] sm:w-[28%] lg:w-[19%] aspect-square rounded-2xl overflow-hidden bg-[#EEF8FF] border border-[var(--c-line,#D4ECFD)]"
          >
            <Image src={p.image || "/placeholder.jpg"} alt={p.name} fill sizes="(max-width: 640px) 42vw, 20vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
            <span className="absolute left-2 bottom-2 bg-[var(--c-navy,#0D4478)]/90 text-white text-[11px] font-bold font-mono px-2 py-1 rounded-md">
              ৳{Number(p.price).toLocaleString()}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
