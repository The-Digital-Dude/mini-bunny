import prisma from "@/lib/prisma"
import { bundlePrice } from "@/lib/bundlePrice"
import Link from "next/link"
import Image from "next/image"
import type { Metadata } from "next"
import { BunnyIcon } from "@/components/store/BunnyLogo"
import { Gift, Sparkles, Check, ArrowRight, ShoppingBag } from "lucide-react"
import FadeIn from "@/components/ui/FadeIn"

export const metadata: Metadata = {
  title: "Baby Bundles & Starter Kits",
  description: "Save more with our curated baby bundles: Newborn Starter Kit, Feeding Sets, and Baby Care Hampers.",
}

export const revalidate = 300

export default async function BundlesPage() {
  const bundles = await prisma.bundle.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
        include: { product: { include: { images: { take: 1 } } } },
      },
    },
  }).catch(() => [])

  return (
    <div className="w-full bg-[var(--c-bg,#F8FCFF)] pb-24">
      
      {/* Header */}
      <section className="relative bg-gradient-to-b from-[var(--c-soft,#E3F3FE)]/80 via-[var(--c-pink-soft,#FFF0F3)]/40 to-[var(--c-bg,#F8FCFF)] py-20 px-4 text-center overflow-hidden border-b border-[var(--c-line,#D4ECFD)]">
        <div className="relative z-10 max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 border border-[var(--c-line,#D4ECFD)] text-[var(--c-blue-dark,#17639B)] font-bold text-xs uppercase tracking-widest shadow-sm">
            <Gift className="w-4 h-4 text-[var(--c-pink,#C4336A)]" />
            <span>Curated Value Sets</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-heading font-black text-[var(--c-navy,#0D4478)] tracking-tight">
            Baby Bundles & Starter Kits
          </h1>

          <p className="text-base md:text-lg text-[#55636F] max-w-xl mx-auto">
            Everything your baby needs bundled together with love.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-6xl mt-12 space-y-12">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {bundles.length === 0 && <p className="md:col-span-3 text-center text-[#55636F] py-12">No bundles yet. Please check back soon.</p>}
          {bundles.map((bundle: any, idx: number) => {
            const { full, price } = bundlePrice(bundle)
            const savings = full - price
            const itemsList: string[] = bundle.items.map((i: any) => i.product.name)

            return (
              <FadeIn key={bundle.id || bundle.slug} delay={idx * 0.15}>
                <div className="group bg-white rounded-3xl border border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-blue,#1F74B2)] overflow-hidden shadow-sm hover:shadow-bunny transition-all duration-300 flex flex-col h-full hover:-translate-y-1.5">
                  
                  {/* Image */}
                  <div className="relative aspect-[4/3] bg-[var(--c-bg,#F8FCFF)] overflow-hidden">
                    {bundle.image ? (
                      <Image
                        src={bundle.image}
                        alt={bundle.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[var(--c-soft,#E3F3FE)] text-[var(--c-blue-dark,#17639B)]">
                        <BunnyIcon className="w-12 h-12 opacity-50" />
                      </div>
                    )}

                    {savings && savings > 0 && (
                      <div className="absolute top-3.5 left-3.5 bg-[var(--c-pink,#C4336A)] text-white text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full shadow-sm">
                        Save ৳{savings.toLocaleString()}
                      </div>
                    )}

                  </div>

                  {/* Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-3">
                      <h2 className="font-heading font-black text-xl text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-blue-dark,#17639B)] transition-colors">
                        {bundle.name}
                      </h2>
                      <p className="text-xs text-[#55636F] line-clamp-3 leading-relaxed">
                        {bundle.description}
                      </p>

                      {/* Included Items Pill List */}
                      {itemsList.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-[var(--c-line,#D4ECFD)]">
                          <span className="text-[11px] font-bold text-[#55636F] uppercase tracking-wider">
                            What's Included:
                          </span>
                          <ul className="space-y-1">
                            {itemsList.map((item: string, i: number) => (
                              <li key={i} className="text-xs text-[var(--c-navy,#0D4478)] flex items-center gap-1.5 font-medium">
                                <Check className="w-3.5 h-3.5 text-[#1F7A46] shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Pricing & CTA */}
                    <div className="pt-4 border-t border-[var(--c-line,#D4ECFD)] flex items-center justify-between">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-mono font-black text-[var(--c-navy,#0D4478)]">
                            ৳{price.toLocaleString()}
                          </span>
                          {savings > 0 && (
                            <span className="text-xs font-mono text-[#55636F] line-through">
                              ৳{full.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#1F7A46] font-bold">In Stock & Gift-Ready</span>
                      </div>

                      <Link
                        href={`/bundles/${bundle.slug}`}
                        className="px-4 py-2.5 bg-[var(--c-blue,#1F74B2)] hover:bg-[var(--c-blue,#1F74B2)] text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-1.5"
                      >
                        <span>View Kit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                  </div>
                </div>
              </FadeIn>
            )
          })}
        </div>

      </div>
    </div>
  )
}
