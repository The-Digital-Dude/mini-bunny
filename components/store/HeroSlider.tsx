"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { HeroSlide } from "@/lib/heroSlides"

const FOCUS = { left: "object-left", center: "object-center", right: "object-right" } as const

export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const track = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const many = slides.length > 1

  const go = useCallback((i: number) => {
    const el = track.current
    if (!el) return
    const next = (i + slides.length) % slides.length
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" })
  }, [slides.length])

  useEffect(() => {
    if (!many || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setTimeout(() => go(index + 1), 5000)
    return () => clearTimeout(t)
  }, [index, paused, many, go])

  return (
    <div
      className="relative w-full"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none rounded-3xl"
      >
        {slides.map((s, i) => (
          <div key={s.image + i} className="w-full shrink-0 snap-start" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
            <Link href={s.link} tabIndex={i === index ? 0 : -1} className="block bg-[var(--c-soft,#E3F3FE)]">
              <picture>
                <source media="(min-width: 640px)" srcSet={s.image} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.mobileImage || s.image}
                  alt={s.title || "Mini Bunny banner"}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  className={`w-full aspect-square sm:aspect-video object-cover ${s.mobileImage ? "object-center" : FOCUS[s.focus]} sm:object-center`}
                />
              </picture>
              {/* Phones: real text and button, since text baked into a wide banner is too small to read */}
              <span className="sm:hidden flex flex-col items-center gap-3 p-4 text-center">
                {s.title && <span className="font-heading font-black text-xl leading-snug text-[var(--c-navy,#0D4478)]">{s.title}</span>}
                <span className="inline-flex min-h-11 items-center rounded-full bg-[var(--c-pink,#C4336A)] px-7 text-sm font-extrabold text-white">{s.buttonText}</span>
              </span>
            </Link>
          </div>
        ))}
      </div>

      {many && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Previous slide" className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[var(--c-navy,#0D4478)] shadow-md hover:bg-white">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Next slide" className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[var(--c-navy,#0D4478)] shadow-md hover:bg-white">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="mt-2 flex justify-center">
            {slides.map((_, i) => (
              <button key={i} type="button" onClick={() => go(i)} aria-label={`Show slide ${i + 1}`} aria-current={i === index} className="flex h-6 min-w-6 items-center justify-center px-1">
                <span className={`block h-2 rounded-full transition-all ${i === index ? "w-6 bg-[var(--c-blue,#1F74B2)]" : "w-2 bg-[#BCE3FB]"}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
