import { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import ProductCard from "@/components/store/ProductCard"
import { BunnyIcon } from "@/components/store/BunnyLogo"
import { Gift, Heart, Sparkles, Star, ArrowRight, CheckCircle2, ShieldCheck, Truck } from "lucide-react"
import FadeIn from "@/components/ui/FadeIn"
import HamperBuilder from "@/components/store/HamperBuilder"
import { getContent } from "@/lib/siteContentServer"
import { HAMPER_STEPS } from "@/lib/siteContent"

export const metadata: Metadata = {
  title: "Baby Shower Gifts & Keepsake Hampers",
  description: "Explore premium baby shower gifts, newborn welcome boxes, and organic milestone hampers crafted with love for little ones.",
}

export const revalidate = 300

export default async function GiftsPage() {
  const [giftProducts, bundles] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: "Gift", mode: "insensitive" } },
          { name: { contains: "Set", mode: "insensitive" } },
          { isFeatured: true },
        ],
      },
      include: { category: true, images: true, variants: true },
      take: 8,
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
    prisma.bundle.findMany({
      where: { isActive: true },
      include: {
        items: {
          include: { product: { include: { images: true } } },
        },
      },
      take: 3,
    }).catch(() => []),
  ])

  const content = await getContent("gifts")
  const picks = content.hamperItems.map((h: any) => h.productId)
  const hamperProducts = picks.length
    ? await prisma.product.findMany({ where: { id: { in: picks }, isActive: true }, include: { images: { take: 1 }, variants: { where: { stock: { gt: 0 } } } } }).catch(() => [])
    : []
  // only offer the builder when every configured step has something in stock
  const steps = HAMPER_STEPS.filter((name) => content.hamperItems.some((h: any) => h.step === name)).map((name) => ({
    name,
    products: content.hamperItems
      .filter((h: any) => h.step === name)
      .map((h: any) => hamperProducts.find((p) => p.id === h.productId))
      .filter((p: any) => p?.variants.length)
      .map((p: any) => ({ id: p.id, name: p.name, slug: p.slug, price: Number(p.price), image: p.images[0]?.url ?? "", variants: p.variants.map((v: any) => ({ id: v.id, size: v.size, color: v.color })) })),
  }))
  const hamper = steps.length > 0 && steps.every((s) => s.products.length) ? steps : null

  return (
    <div className="w-full bg-[var(--c-bg,#F8FCFF)] pb-24">
      
      {/* Hero */}
      <section className="relative bg-gradient-to-b from-[var(--c-pink-soft,#FFF0F3)]/80 via-[#F3FAFF]/60 to-[var(--c-bg,#F8FCFF)] py-20 px-4 text-center overflow-hidden border-b border-[var(--c-line,#D4ECFD)]">
        <div className="absolute top-0 right-10 w-72 h-72 rounded-full bg-[var(--c-pink-light,#F3849B)]/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-72 h-72 rounded-full bg-[var(--c-blue,#1F74B2)]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 border border-[var(--c-line,#D4ECFD)] text-[var(--c-pink,#C4336A)] font-bold text-xs uppercase tracking-widest shadow-sm">
            <Gift className="w-4 h-4" />
            <span>The Baby Gift Boutique</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-heading font-black text-[var(--c-navy,#0D4478)] tracking-tight">
            {content.heading}
          </h1>

          <p className="text-base md:text-lg text-[#55636F] max-w-xl mx-auto">
            {content.subheading}
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-6xl mt-12 space-y-16">
        
        {/* Gift Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {content.cards.map((c: any, i: number) => {
            // chosen in admin, otherwise one of our own illustrations, matched to where the card leads
            const art = c.link?.includes("gift-card") ? "gift-cards" : c.link?.includes("bundle") ? "bundles" : "box"
            const picture = c.image || `/gifts/${art}.svg`
            return (
            <FadeIn key={c.title} delay={i * 0.1}>
              <Link
                href={c.link || "/shop"}
                className="group p-5 bg-white rounded-3xl border border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-pink-light,#F3849B)] shadow-sm hover:shadow-bunny-pink transition-all duration-300 flex flex-col justify-between h-full hover:-translate-y-1"
              >
                <div className="space-y-3">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F3FAFF]">
                      <Image src={picture} alt={c.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{c.emoji}</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--c-pink-soft,#FFF0F3)] text-[var(--c-pink,#C4336A)]">
                      {c.tag}
                    </span>
                  </div>
                  <h3 className="font-heading font-black text-lg text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-pink,#C4336A)] transition-colors">
                    {c.title}
                  </h3>
                  <p className="text-xs text-[#55636F] leading-relaxed">
                    {c.text}
                  </p>
                </div>

                <div className="pt-6 border-t border-[var(--c-line,#D4ECFD)] flex items-center justify-between text-xs font-bold text-[var(--c-pink,#C4336A)]">
                  <span>Explore Gifts</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            </FadeIn>
          )})}
        </div>

        {/* Gift Wrapping Feature Highlight Banner */}
        {content.bannerTitle && <FadeIn>
          <div className="p-8 md:p-12 rounded-3xl bg-gradient-to-r from-[var(--c-pink-soft,#FFF0F3)] via-[#F3FAFF] to-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] flex flex-col md:flex-row items-center gap-8 shadow-sm">
            <div className="w-20 h-20 rounded-3xl bg-white text-[var(--c-pink,#C4336A)] flex items-center justify-center shrink-0 shadow-md">
              <Gift className="w-10 h-10" />
            </div>
            <div className="flex-1 space-y-2 text-center md:text-left">
              <h2 className="text-2xl md:text-3xl font-heading font-black text-[var(--c-navy,#0D4478)]">
                {content.bannerTitle}
              </h2>
              <p className="text-xs md:text-sm text-[#55636F] leading-relaxed max-w-2xl">
                {content.bannerText}
              </p>
            </div>
            <Link
              href={content.bannerLink || "/bundles"}
              className="px-6 py-3.5 bg-[var(--c-pink,#C4336A)] hover:bg-[var(--c-pink-light,#F3849B)] text-white font-bold text-xs rounded-2xl shadow-sm transition-all shrink-0"
            >
              {content.bannerButton || "Shop now"}
            </Link>
          </div>
        </FadeIn>}

        {hamper && <HamperBuilder title={content.hamperTitle} discountPct={Math.min(90, Number(content.hamperDiscount) || 0)} steps={hamper} />}

        {/* Ready-to-Gift Products Grid */}
        <div className="space-y-8">
          <div className="flex items-end justify-between border-b border-[var(--c-line,#D4ECFD)] pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--c-pink,#C4336A)]">Ready to Gift</span>
              <h2 className="text-2xl md:text-3xl font-heading font-black text-[var(--c-navy,#0D4478)]">
                Popular Gifts
              </h2>
            </div>
            <Link href="/shop" className="text-xs font-bold text-[var(--c-blue-dark,#17639B)] hover:underline flex items-center gap-1">
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {serialize(giftProducts).map((prod: any) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
