import HeroSlider from "@/components/store/HeroSlider"
import { DEFAULT_HERO_SLIDES, HERO_SLIDES_KEY, parseHeroSlides } from "@/lib/heroSlides"
import prisma from "@/lib/prisma"
import Link from "next/link"
import Image from "next/image"
import ProductCard from "@/components/store/ProductCard"
import HomeAgeFilter from "@/components/store/HomeAgeFilter"
import HomeRecentlyViewed from "@/components/store/HomeRecentlyViewed"
import { BunnyIcon } from "@/components/store/BunnyLogo"
import {
  Heart,
  ShieldCheck,
  Award,
  Users,
  Gift,
  ArrowRight,
  Truck,
  RotateCcw,
  CheckCircle2,
  Star,
  ShoppingBag,
  Clock,
  Baby,
  Smile,
  Feather,
  Package,
  Layers,
} from "lucide-react"
import { serialize } from "@/lib/utils"
import FadeIn from "@/components/ui/FadeIn"
import OfferBanner from "@/components/store/OfferBanner"
import { getContent } from "@/lib/siteContentServer"
import { bundlePrice } from "@/lib/bundlePrice"

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

export const revalidate = 300 // ISR: revalidate homepage every 5 minutes

export const metadata = {
  title: "Mini Bunny — Premium Baby & Kids Boutique | Made with Love for Little Ones",
  description: "Baby and kids clothing, essentials and gifts with delivery across Bangladesh.",
}

export default async function StoreHomepage() {
  const [rootCategories, allProducts, bundles] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      include: { children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: { sortOrder: "asc" },
    }).catch(() => []),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: true, images: true, variants: true },
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
    prisma.bundle.findMany({
      where: { isActive: true },
      include: { items: { include: { product: { select: { price: true } } } } },
      take: 3,
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
  ])

  const serializedProducts = serialize(allProducts)
  const featuredProducts = serializedProducts.filter((p: any) => p.isFeatured)

  // Today's deals: discounted products first, then newest to fill 10 slots
  const onSale = serializedProducts.filter((p: any) => Number(p.comparePrice) > Number(p.price))
  const dealProducts = [...onSale, ...serializedProducts.filter((p: any) => !onSale.includes(p))].slice(0, 10)
  const pickProducts = (featuredProducts.length >= 3 ? featuredProducts : serializedProducts).slice(0, 6)

  // Gift occasions: real subcategories of the gift department when present, else curated searches
  const giftCat = rootCategories.find((c) => /gift/i.test(c.slug))
  const content = await getContent("home")
  const fallbackImg = "/logo-icon.png"
  const occasions = (giftCat?.children?.length ?? 0) >= 3
    ? giftCat!.children.slice(0, 6).map((c: any) => ({ label: c.name, href: `/shop?category=${c.slug}`, image: c.image || fallbackImg }))
    : content.occasions.filter((o: any) => o.label).map((o: any) => ({ label: o.label, href: o.link || "/shop", image: o.image || fallbackImg }))
  const reviews = content.reviews.filter((r: any) => r.name && r.comment)
  const gallery = content.gallery.filter((g: any) => g.image)

  // Category rows: the ones picked in Admin → Site Content, otherwise the first that have products
  const picked = content.categories.map((c: any) => rootCategories.find((r) => r.slug === c.slug)).filter(Boolean) as typeof rootCategories
  const categoryRows = (picked.length ? picked : rootCategories)
    .map((cat) => {
      const ids = new Set<string>([cat.id, ...cat.children.map((c: any) => c.id)])
      return { cat, products: serializedProducts.filter((p: any) => ids.has(p.categoryId)).slice(0, 4) }
    })
    .filter((r) => r.products.length > 0)
    .slice(0, 5)

  const heroRow = await prisma.setting.findUnique({ where: { key: HERO_SLIDES_KEY } }).catch(() => null)
  const heroSlides = (heroRow ? parseHeroSlides(heroRow.value) : DEFAULT_HERO_SLIDES).filter((x) => x.active)

  // our own illustration until a tile picture is chosen in admin
  const giftImage = content.giftImage || "/gifts/collection.svg"

  const giftTile = (size: string) => (
          <Link
            href={content.giftLink || "/gifts"}
            className={`group relative block overflow-hidden rounded-3xl border border-[#D4ECFD] bg-[#FFF0F3] ${size}`}
          >
            <Image src={giftImage} alt="" fill sizes="(max-width: 1024px) 100vw, 33vw" className={`${content.giftImage ? "object-cover" : "object-contain object-top"} group-hover:scale-105 transition-transform duration-500`} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D4478]/75 via-[#0D4478]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-6 text-white">
              <p className="font-heading font-black text-xl">{content.giftTitle}</p>
              <p className="text-xs font-bold mt-1 inline-flex items-center gap-1">{content.giftText} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" /></p>
            </div>
          </Link>
  )

  return (
    <div className="w-full bg-[#F8FCFF] text-[#0D4478] overflow-x-hidden">
      <OfferBanner />
      {/* ── HERO: main banner + promo tile ───────────────────────── */}
      <section className="container mx-auto pt-4 md:pt-6">
        {heroSlides.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5">
            <div className="lg:col-span-2 min-w-0">
              <HeroSlider slides={heroSlides} />
            </div>
            {/* bottom margin keeps the tile level with the banner, above the slide dots */}
            {giftTile(`min-h-[180px] lg:min-h-0 ${heroSlides.length > 1 ? "lg:mb-8" : ""}`)}
          </div>
        ) : (
          giftTile("min-h-[260px]")
        )}
      </section>

      {/* ── MOST POPULAR CATEGORIES ─────────────────────────────── */}
      {rootCategories.length > 0 && (
        <section className="container mx-auto pt-10 md:pt-14">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg md:text-xl font-heading font-black text-[#0D4478]">Most popular categories</h2>
            <Link href="/shop" className="text-xs font-bold text-[#17639B] hover:text-[#17639B] flex items-center gap-1">
              All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex md:grid md:grid-cols-5 gap-3 md:gap-4 overflow-x-auto snap-x scrollbar-none pb-1">
            {rootCategories.slice(0, 5).map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                className="group shrink-0 snap-start w-[46%] sm:w-[31%] md:w-auto min-w-0"
              >
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#EEF8FF] border border-[#D4ECFD]">
                  <Image
                    src={cat.image || fallbackImg}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 46vw, 20vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <p className="mt-2 text-xs font-bold text-center text-[#0D4478] group-hover:text-[#17639B] transition-colors line-clamp-1">{cat.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── CATEGORY ROWS: category on the left, its products beside it ── */}
      {categoryRows.map(({ cat, products }) => (
        <section key={cat.id} className="container mx-auto pt-10 md:pt-14">
          <div className="flex items-start gap-3 md:gap-4 overflow-x-auto snap-x scrollbar-none pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
            <Link href={`/shop?category=${cat.slug}`} className="group relative shrink-0 snap-start w-[46%] sm:w-[31%] lg:w-auto overflow-hidden rounded-xl border border-[#D4ECFD] bg-[#EEF8FF] aspect-[3/4]">
              <Image src={cat.image || fallbackImg} alt="" fill sizes="(max-width: 1024px) 46vw, 20vw" className={`${content.giftImage ? "object-cover" : "object-contain object-top"} group-hover:scale-105 transition-transform duration-500`} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D4478]/80 via-[#0D4478]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h2 className="font-heading font-black text-xl">{cat.name}</h2>
                <p className="text-xs font-bold mt-1 inline-flex items-center gap-1">View all <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" /></p>
              </div>
            </Link>
              {products.map((p: any) => (
                <div key={p.id} className="shrink-0 snap-start w-[46%] sm:w-[31%] lg:w-auto min-w-0">
                  <ProductCard product={p} />
                </div>
              ))}
          </div>
        </section>
      ))}

      <HomeRecentlyViewed />

      {/* ── TODAY'S BIG DEALS ───────────────────────────────────── */}
      {dealProducts.length > 0 && (
        <section className="container mx-auto pt-10 md:pt-14">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg md:text-xl font-heading font-black text-[#0D4478]">Today&apos;s big deals</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3 gap-y-6 md:gap-x-4">
            {dealProducts.map((p: any) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <Link
            href="/shop?sale=true"
            className="mt-6 flex items-center justify-center gap-1.5 w-full py-3 rounded-xl bg-white border border-[#D4ECFD] hover:border-[#1F74B2] text-xs font-bold text-[#0D4478] transition-colors"
          >
            Show more deals <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      )}

      {/* ── GIFTS FOR EVERY OCCASION ────────────────────────────── */}
      {occasions.length > 0 && (
      <section className="container mx-auto pt-10 md:pt-14">
        <h2 className="text-lg md:text-xl font-heading font-black text-[#0D4478] text-center mb-6">Gifts for every occasion</h2>
        <div className="flex md:justify-center gap-5 md:gap-8 overflow-x-auto scrollbar-none pb-1">
          {occasions.map((o: any) => (
            <Link key={o.label} href={o.href} className="group shrink-0 w-24 md:w-28 text-center">
              <div className="relative w-24 h-24 md:w-28 md:h-28 mx-auto rounded-full overflow-hidden bg-[#EEF8FF] border-2 border-white shadow-sm ring-1 ring-[#D4ECFD] group-hover:ring-[#F3849B] transition-all">
                <Image src={o.image} alt={o.label} fill sizes="112px" className="object-cover group-hover:scale-110 transition-transform duration-500" />
              </div>
              <p className="mt-2 text-xs font-bold text-[#0D4478] group-hover:text-[#C4336A] transition-colors line-clamp-2">{o.label}</p>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* ── EDITORS' PICKS ──────────────────────────────────────── */}
      {pickProducts.length > 0 && (
        <section className="container mx-auto pt-10 md:pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-[#E3F3FE] border border-[#D4ECFD] p-6 md:p-8 flex flex-col justify-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#17639B]">Editors&apos; picks</span>
              <h2 className="text-2xl font-heading font-black text-[#0D4478]">Parent favorites</h2>
              <p className="text-sm text-[#55636F] leading-relaxed">Hand-picked essentials our community reaches for again and again.</p>
              <Link href="/shop" className="self-start mt-1 px-4 py-2 rounded-xl bg-white border border-[#D4ECFD] text-xs font-bold text-[#0D4478] hover:border-[#1F74B2] transition-colors inline-flex items-center gap-1.5">
                Shop these finds <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {pickProducts.map((p: any) => (
                <Link key={p.id} href={`/shop/${p.slug}`} className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#EEF8FF] border border-[#D4ECFD]">
                  <Image src={p.images?.[0]?.url || "/placeholder.jpg"} alt={p.name} fill sizes="(max-width: 640px) 50vw, 22vw" className={`${content.giftImage ? "object-cover" : "object-contain object-top"} group-hover:scale-105 transition-transform duration-500`} />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 pt-8">
                    <p className="text-white text-xs font-bold line-clamp-1">{p.name}</p>
                    <p className="text-white/90 text-[11px] font-mono">৳{Number(p.price).toLocaleString()}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: INTERACTIVE AGE STAGE FILTER
      ───────────────────────────────────────────────────────────── */}
      <section className="py-12 md:py-16 bg-[#F8FCFF]">
        <div className="container mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#C4336A] flex items-center justify-center gap-1.5">
              <Baby className="w-4 h-4" /> Fit For Every Growth Stage
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-black text-[#0D4478]">
              Find Products For Your Baby
            </h2>
            <p className="text-sm text-[#55636F]">
              Pick your baby&apos;s age stage for instant size recommendations and curated babywear.
            </p>
          </div>

          <HomeAgeFilter allProducts={serializedProducts as any} ages={(await getContent("store")).ages} />
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 4: FEATURED BESTSELLERS
      ───────────────────────────────────────────────────────────── */}
      {featuredProducts.length > 0 && (
        <section className="py-12 md:py-16 bg-white border-y border-[#D4ECFD]">
          <div className="container mx-auto">
            <div className="flex flex-col sm:flex-row items-center justify-between mb-10 gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#17639B] flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 fill-current text-amber-400" /> Parent Favorites
                </span>
                <h2 className="text-2xl md:text-3xl font-heading font-black text-[#0D4478] mt-1">
                  Mini Bunny Bestsellers
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs font-bold text-[#17639B] hover:text-[#17639B] flex items-center gap-1 transition-colors"
              >
                <span>View Full Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {featuredProducts.map((p: any) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION 5: GIFT COLLECTIONS & BUNDLES
      ───────────────────────────────────────────────────────────── */}
      {bundles.length > 0 && (
        <section className="py-12 md:py-16 bg-gradient-to-b from-[#FFF0F3]/40 via-[#F8FCFF] to-white border-b border-[#D4ECFD]">
          <div className="container mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C4336A] flex items-center justify-center gap-1.5">
                <Gift className="w-4 h-4" /> Baby Shower & Milestones
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-black text-[#0D4478]">
                Bundles & Starter Kits
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {bundles.map((bundle: any) => {
                const { full, price } = bundlePrice(bundle)
                return (
                <div
                  key={bundle.id}
                  className="group rounded-3xl overflow-hidden border border-[#D4ECFD] bg-white p-5 shadow-sm hover:shadow-xl hover:border-[#F3849B]/40 transition-all flex flex-col justify-between"
                >
                  <Link href={`/bundles/${bundle.slug || bundle.id}`} className="space-y-4 block">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F8FCFF] border border-[#D4ECFD]">
                      <Image
                        src={bundle.image || fallbackImg}
                        alt={bundle.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>

                    <div>
                      <h3 className="font-heading font-black text-lg text-[#0D4478] group-hover:text-[#C4336A] transition-colors">
                        {bundle.name}
                      </h3>
                      <p className="text-xs text-[#55636F] mt-1.5 line-clamp-2 leading-relaxed">
                        {bundle.description}
                      </p>
                    </div>
                  </Link>

                  <div className="pt-5 mt-4 border-t border-[#D4ECFD] flex items-center justify-between">
                    <div>
                      {full > price && (
                        <span className="text-xs text-[#55636F] line-through block font-mono">
                          ৳{full.toLocaleString()}
                        </span>
                      )}
                      <span className="text-lg font-black font-mono text-[#0D4478]">
                        ৳{price.toLocaleString()}
                      </span>
                    </div>

                    <Link
                      href={`/bundles/${bundle.slug || bundle.id}`}
                      className="px-4 py-2 bg-[#C4336A] hover:bg-[#C4336A] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Send as Gift</span>
                    </Link>
                  </div>
                </div>
              )})}
            </div>
          </div>
        </section>
      )}

      {content.trust.length > 0 && (
        <section className="py-12 bg-white">
          <div className="container mx-auto flex flex-wrap justify-center gap-6">
            {content.trust.map((x: any, i: number) => (
              <div key={i} className="w-full sm:w-64 p-6 rounded-3xl bg-[#F8FCFF] border border-[#D4ECFD] space-y-2">
                <ShieldCheck className="w-6 h-6 text-[#17639B]" />
                <h3 className="font-heading font-black text-base text-[#0D4478]">{x.title}</h3>
                <p className="text-xs text-[#55636F] leading-relaxed">{x.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="py-12 md:py-16 border-t border-[#D4ECFD]">
          <div className="container mx-auto">
            <h2 className="text-3xl font-heading font-black text-[#0D4478] text-center mb-8">{content.reviewsTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((r: any, i: number) => (
                <figure key={i} className="p-6 rounded-3xl bg-white border border-[#D4ECFD] space-y-3">
                  <blockquote className="text-xs text-[#0D4478] italic leading-relaxed">&ldquo;{r.comment}&rdquo;</blockquote>
                  <figcaption className="text-xs font-bold text-[#0D4478]">
                    {r.name}
                    <span className="block font-normal text-[11px] text-[#55636F]">{[r.detail, r.location].filter(Boolean).join(" · ")}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="py-12 md:py-16 bg-white border-t border-[#D4ECFD]">
          <div className="container mx-auto space-y-6 text-center">
            <h2 className="text-2xl font-heading font-black text-[#0D4478]">{content.galleryTitle}</h2>
            {content.galleryText && <p className="text-sm text-[#55636F]">{content.galleryText}</p>}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
              {gallery.map((g: any, i: number) => {
                const product = serializedProducts.find((p: any) => p.id === g.productId)
                return (
                  <div key={i} className="rounded-2xl overflow-hidden border border-[#D4ECFD]">
                    <div className="relative aspect-square">
                      <Image src={g.image} alt={g.caption || g.handle || "Customer photo"} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
                    </div>
                    <div className="p-3 space-y-1">
                      {g.handle && <p className="text-xs font-bold text-[#0D4478]">{g.handle}</p>}
                      {g.caption && <p className="text-[11px] text-[#55636F]">{g.caption}</p>}
                      {product && <Link href={`/shop/${product.slug}`} className="text-[11px] font-bold text-[#C4336A] underline">Shop {product.name}</Link>}
                    </div>
                  </div>
                )
              })}
            </div>
            {content.galleryLink && <a href={content.galleryLink} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-[#17639B] underline">Follow us on Instagram</a>}
          </div>
        </section>
      )}

    </div>
  )
}
