import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Baby, Gift, ShieldCheck, Star } from "lucide-react"
import HeroSlider from "@/components/store/HeroSlider"
import ProductCard from "@/components/store/ProductCard"
import HomeAgeFilter from "@/components/store/HomeAgeFilter"
import HomeRecentlyViewed from "@/components/store/HomeRecentlyViewed"
import Countdown from "@/components/store/home/Countdown"
import { bundlePrice } from "@/lib/bundlePrice"
import { parseHeroSlides } from "@/lib/heroSlides"
import { isShowing, safeLink, type HomeSection } from "@/lib/homeLayout"
import type { HomeData } from "@/components/store/home/load"

const fallbackImg = "/logo-icon.png"
const h2 = "text-lg md:text-xl font-heading font-black text-[var(--c-navy,#0D4478)]"
const pill = "self-start mt-1 px-4 py-2 rounded-xl bg-white border border-[var(--c-line,#D4ECFD)] text-xs font-bold text-[var(--c-navy,#0D4478)] hover:border-[var(--c-blue,#1F74B2)] inline-flex items-center gap-1.5 min-h-10"
const BG = { white: "bg-white", blue: "bg-[var(--c-soft,#E3F3FE)]", pink: "bg-[var(--c-pink-soft,#FFF0F3)]" }
const rows = (v: unknown) => (Array.isArray(v) ? (v as any[]) : [])

function chosen(data: HomeData, items: unknown) {
  return rows(items).map((i) => data.products.find((p) => p.id === i.productId)).filter(Boolean) as any[]
}

// the owner's "show these first" products, then the rest as before
function pin(data: HomeData, items: unknown, list: any[]) {
  const first = chosen(data, items)
  return first.length ? [...first, ...list.filter((x) => !first.some((f) => f.id === x.id))] : list
}

function videoSrc(url: string) {
  const yt = url.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`
  if (/^https:\/\/(www\.)?(facebook\.com|fb\.watch)\//.test(url)) return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`
  return null
}

function Heading({ eyebrow, title, text, icon: Icon }: { eyebrow?: string; title?: string; text?: string; icon?: typeof Baby }) {
  if (!eyebrow && !title && !text) return null
  return (
    <div className="text-center max-w-2xl mx-auto mb-8 space-y-2">
      {eyebrow && <span className="text-xs font-bold uppercase tracking-wider text-[var(--c-pink,#C4336A)] flex items-center justify-center gap-1.5">{Icon && <Icon className="w-4 h-4" />} <span key={eyebrow} data-edit="eyebrow">{eyebrow}</span></span>}
      {title && <h2 key={title} data-edit="heading" className="text-2xl md:text-3xl font-heading font-black text-[var(--c-navy,#0D4478)]">{title}</h2>}
      {text && <p key={text} data-edit="text" className="text-sm text-[#55636F]">{text}</p>}
    </div>
  )
}

/** One section's content, or null when it has nothing to show. */
function body(s: HomeSection, data: HomeData): React.ReactNode {
  const p = s.props
  switch (s.type) {
    case "banners": {
      // slides edited in the builder win; until then the ones saved in Settings show
      const own = parseHeroSlides(JSON.stringify(rows(p.slides).map((x) => ({ ...x, active: x.show !== "Hide" }))))
      const slides = own.length ? own.filter((x) => x.active) : data.slides
      const tile = (size: string) => p.tile !== "Hide" && (
        <Link href={safeLink(p.giftLink, "/gifts")} className={`group relative block overflow-hidden rounded-3xl border border-[var(--c-line,#D4ECFD)] bg-[var(--c-pink-soft,#FFF0F3)] ${size}`}>
          <Image src={p.giftImage || "/gifts/collection.svg"} alt="" fill sizes="(max-width: 1024px) 100vw, 33vw" className={`${p.giftImage ? "object-cover" : "object-contain object-top"} group-hover:scale-105 transition-transform duration-500`} />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-navy,#0D4478)]/75 via-[var(--c-navy,#0D4478)]/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 md:p-6 text-white">
            <p key={p.giftTitle} data-edit="giftTitle" className="font-heading font-black text-xl">{p.giftTitle}</p>
            <p className="text-xs font-bold mt-1 inline-flex items-center gap-1"><span key={p.giftText} data-edit="giftText">{p.giftText}</span> <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" /></p>
          </div>
        </Link>
      )
      if (!slides.length) return tile("min-h-[260px]") ? <div className="container mx-auto">{tile("min-h-[260px]")}</div> : null
      return (
        <div className="container mx-auto">
          <div className={`grid grid-cols-1 gap-4 md:gap-5 ${p.tile !== "Hide" ? "lg:grid-cols-3" : ""}`}>
            <div className={`min-w-0 ${p.tile !== "Hide" ? "lg:col-span-2" : ""}`}><HeroSlider key={slides.length} slides={slides} /></div>
            {/* bottom margin keeps the tile level with the banner, above the slide dots */}
            {tile(`min-h-[180px] lg:min-h-0 ${slides.length > 1 ? "lg:mb-8" : ""}`)}
          </div>
        </div>
      )
    }
    case "categories": {
      const picks = rows(p.items).map((i) => data.inCategory(i.slug)?.category).filter(Boolean) as any[]
      const list = picks.length ? picks : data.categories.slice(0, 5)
      if (!list.length) return null
      return (
        <div className="container mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 key={p.heading} data-edit="heading" className={h2}>{p.heading}</h2>
            <Link href="/shop" className="text-xs font-bold text-[var(--c-blue-dark,#17639B)] flex items-center gap-1">All <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="flex md:grid md:grid-cols-5 gap-3 md:gap-4 overflow-x-auto snap-x scrollbar-none pb-1">
            {list.map((cat: any) => (
              <Link key={cat.id} href={`/shop?category=${cat.slug}`} className="group shrink-0 snap-start w-[46%] sm:w-[31%] md:w-auto min-w-0">
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#EEF8FF] border border-[var(--c-line,#D4ECFD)]">
                  <Image src={cat.image || fallbackImg} alt={cat.name} fill sizes="(max-width: 768px) 46vw, 20vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <p className="mt-2 text-xs font-bold text-center text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-blue-dark,#17639B)] transition-colors line-clamp-1">{cat.name}</p>
              </Link>
            ))}
          </div>
        </div>
      )
    }
    case "categoryRow": {
      const found = data.inCategory(p.slug)
      if (!found?.products.length) return null
      const { category: cat, products } = found
      return (
        <div className="container mx-auto">
          <div className="flex items-start gap-3 md:gap-4 overflow-x-auto snap-x scrollbar-none pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible">
            <Link href={`/shop?category=${cat.slug}`} className="group relative shrink-0 snap-start w-[46%] sm:w-[31%] lg:w-auto overflow-hidden rounded-xl border border-[var(--c-line,#D4ECFD)] bg-[#EEF8FF] aspect-[3/4]">
              <Image src={cat.image || fallbackImg} alt="" fill sizes="(max-width: 1024px) 46vw, 20vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--c-navy,#0D4478)]/80 via-[var(--c-navy,#0D4478)]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <h2 className="font-heading font-black text-xl">{cat.name}</h2>
                <p className="text-xs font-bold mt-1 inline-flex items-center gap-1">View all <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" /></p>
              </div>
            </Link>
            {pin(data, p.pinned, products).slice(0, Number(p.count) || 4).map((x: any) => (
              <div key={x.id} className="shrink-0 snap-start w-[46%] sm:w-[31%] lg:w-auto min-w-0"><ProductCard product={x} /></div>
            ))}
          </div>
        </div>
      )
    }
    case "products":
    case "deals": {
      const sale = data.products.filter((x) => Number(x.comparePrice) > Number(x.price))
      const source =
        s.type === "deals" ? [...sale, ...data.products.filter((x) => !sale.includes(x))]
        : p.source === "On sale" ? sale
        : p.source === "Featured" ? data.products.filter((x) => x.isFeatured)
        : p.source === "One category" ? data.inCategory(p.slug)?.products ?? []
        : p.source === "Hand-picked" ? chosen(data, p.items)
        : data.products
      const list = pin(data, p.pinned, source).slice(0, Number(p.count) || 8)
      if (!list.length) return null
      const link = s.type === "deals" ? "/shop?sale=true" : p.link ? safeLink(p.link) : ""
      return (
        <div className="container mx-auto">
          {p.heading && <h2 key={p.heading} data-edit="heading" className={`${h2} mb-4`}>{p.heading}</h2>}
          <div className={`grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-6 md:gap-x-4 ${list.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
            {list.map((x: any) => <ProductCard key={x.id} product={x} />)}
          </div>
          {link && (
            <Link href={link} className="mt-6 flex items-center justify-center gap-1.5 w-full py-3 rounded-xl bg-white border border-[var(--c-line,#D4ECFD)] hover:border-[var(--c-blue,#1F74B2)] text-xs font-bold text-[var(--c-navy,#0D4478)]">
              {s.type === "deals" ? "Show more deals" : "See all"} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )
    }
    case "picks": {
      const featured = data.products.filter((x) => x.isFeatured)
      const picked = chosen(data, p.items)
      const list = (picked.length ? picked : featured.length >= 3 ? featured : data.products).slice(0, 6)
      if (!list.length) return null
      return (
        <div className="container mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-3xl bg-[var(--c-soft,#E3F3FE)] border border-[var(--c-line,#D4ECFD)] p-6 md:p-8 flex flex-col justify-center gap-3">
            <span key={p.eyebrow} data-edit="eyebrow" className="text-[11px] font-bold uppercase tracking-wider text-[var(--c-blue-dark,#17639B)]">{p.eyebrow}</span>
            <h2 key={p.heading} data-edit="heading" className="text-2xl font-heading font-black text-[var(--c-navy,#0D4478)]">{p.heading}</h2>
            <p key={p.text} data-edit="text" className="text-sm text-[#55636F] leading-relaxed">{p.text}</p>
            {p.button && <Link href={safeLink(p.link)} className={pill}><span key={p.button} data-edit="button">{p.button}</span> <ArrowRight className="w-3.5 h-3.5" /></Link>}
          </div>
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {list.map((x: any) => (
              <Link key={x.id} href={`/shop/${x.slug}`} className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#EEF8FF] border border-[var(--c-line,#D4ECFD)]">
                <Image src={x.images?.[0]?.url || "/placeholder.jpg"} alt={x.name} fill sizes="(max-width: 640px) 50vw, 22vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 pt-8">
                  <p className="text-white text-xs font-bold line-clamp-1">{x.name}</p>
                  <p className="text-white/90 text-[11px] font-mono">৳{Number(x.price).toLocaleString()}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )
    }
    case "pictureBanner":
      if (!p.image) return null
      return (
        <div className="container mx-auto">
          <Link href={safeLink(p.link)} className="relative block overflow-hidden rounded-3xl bg-[var(--c-soft,#E3F3FE)]">
            <picture>
              <source media="(min-width: 640px)" srcSet={p.image} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.mobileImage || p.image} alt={p.heading || "Offer"} loading="lazy" className="w-full aspect-[4/3] sm:aspect-[3/1] object-cover" />
            </picture>
            {(p.heading || p.button) && (
              <span className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 bg-gradient-to-t from-[var(--c-navy,#0D4478)]/80 to-transparent p-5 md:p-8 pt-16 text-white">
                {p.heading && <span key={p.heading} data-edit="heading" className="font-heading text-xl md:text-3xl font-black">{p.heading}</span>}
                {p.button && <span key={p.button} data-edit="button" className="inline-flex min-h-10 items-center rounded-full bg-[var(--c-pink,#C4336A)] px-5 text-sm font-bold">{p.button}</span>}
              </span>
            )}
          </Link>
        </div>
      )
    case "textImage":
      if (!p.text && !p.image) return null
      return (
        <div className={`container mx-auto grid items-center gap-6 ${p.image ? "md:grid-cols-2" : "text-center"}`}>
          <div className="flex flex-col gap-3">
            <h2 key={p.heading} data-edit="heading" className="text-2xl md:text-3xl font-heading font-black text-[var(--c-navy,#0D4478)]">{p.heading}</h2>
            <p key={p.text} data-edit="text" className="whitespace-pre-line text-sm leading-relaxed text-[#55636F]">{p.text}</p>
            {p.button && <Link href={safeLink(p.link)} className={`${pill} ${p.image ? "" : "!self-center"}`}><span key={p.button} data-edit="button">{p.button}</span> <ArrowRight className="w-3.5 h-3.5" /></Link>}
          </div>
          {p.image && (
            <div className={`relative aspect-[4/3] overflow-hidden rounded-3xl ${p.side === "Left" ? "md:order-first" : ""}`}>
              <Image src={p.image} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
            </div>
          )}
        </div>
      )
    case "occasions": {
      const own = rows(p.items).filter((o) => o.label).map((o) => ({ label: o.label, href: safeLink(o.link), image: o.image || fallbackImg }))
      const list = own.length ? own : data.giftChildren.map((c) => ({ label: c.name, href: `/shop?category=${c.slug}`, image: c.image || fallbackImg }))
      if (!list.length) return null
      return (
        <div className="container mx-auto">
          <h2 key={p.heading} data-edit="heading" className={`${h2} text-center mb-6`}>{p.heading}</h2>
          <div className="flex md:justify-center gap-5 md:gap-8 overflow-x-auto scrollbar-none pb-1">
            {list.map((o, i) => (
              <Link key={i} href={o.href} className="group shrink-0 w-24 md:w-28 text-center">
                <div className="relative w-24 h-24 md:w-28 md:h-28 mx-auto rounded-full overflow-hidden bg-[#EEF8FF] border-2 border-white shadow-sm ring-1 ring-[var(--c-line,#D4ECFD)]">
                  <Image src={o.image} alt={o.label} fill sizes="112px" className="object-cover group-hover:scale-110 transition-transform duration-500" />
                </div>
                <p className="mt-2 text-xs font-bold text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-pink,#C4336A)] transition-colors line-clamp-2">{o.label}</p>
              </Link>
            ))}
          </div>
        </div>
      )
    }
    case "age": {
      // the age tabs get four products each, not the whole catalogue
      const counts: Record<string, number> = {}
      const picks = new Set<any>(data.products.slice(0, 4))
      for (const age of data.ages) {
        const fits = data.products.filter((x) => x.ages.includes(age.code))
        counts[age.code] = fits.length
        fits.slice(0, 4).forEach((x) => picks.add(x))
      }
      if (!data.ages.length || !data.products.length) return null
      return (
        <div className="container mx-auto">
          <Heading eyebrow={p.eyebrow} title={p.heading} text={p.text} icon={Baby} />
          <HomeAgeFilter products={[...picks]} ages={data.ages} counts={counts} total={data.products.length} />
        </div>
      )
    }
    case "bundles": {
      const list = data.bundles.slice(0, Number(p.count) || 3)
      if (!list.length) return null
      return (
        <div className="container mx-auto">
          <Heading eyebrow={p.eyebrow} title={p.heading} icon={Gift} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {list.map((bundle: any) => {
              const { full, price } = bundlePrice(bundle)
              const href = `/bundles/${bundle.slug || bundle.id}`
              return (
                <div key={bundle.id} className="group rounded-3xl overflow-hidden border border-[var(--c-line,#D4ECFD)] bg-white p-5 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between">
                  <Link href={href} className="space-y-4 block">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[var(--c-bg,#F8FCFF)] border border-[var(--c-line,#D4ECFD)]">
                      <Image src={bundle.image || fallbackImg} alt={bundle.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                    <div>
                      <h3 className="font-heading font-black text-lg text-[var(--c-navy,#0D4478)] group-hover:text-[var(--c-pink,#C4336A)] transition-colors">{bundle.name}</h3>
                      <p className="text-xs text-[#55636F] mt-1.5 line-clamp-2 leading-relaxed">{bundle.description}</p>
                    </div>
                  </Link>
                  <div className="pt-5 mt-4 border-t border-[var(--c-line,#D4ECFD)] flex items-center justify-between">
                    <div>
                      {full > price && <span className="text-xs text-[#55636F] line-through block font-mono">৳{full.toLocaleString()}</span>}
                      <span className="text-lg font-black font-mono text-[var(--c-navy,#0D4478)]">৳{price.toLocaleString()}</span>
                    </div>
                    <Link href={href} className="px-4 py-2 bg-[var(--c-pink,#C4336A)] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 min-h-10"><Gift className="w-3.5 h-3.5" /> Send as Gift</Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )
    }
    case "promises": {
      const list = rows(p.items).filter((x) => x.title || x.text)
      if (!list.length) return null
      return (
        <div className="container mx-auto flex flex-wrap justify-center gap-6">
          {list.map((x, i) => (
            <div key={i} className="w-full sm:w-64 p-6 rounded-3xl bg-[var(--c-bg,#F8FCFF)] border border-[var(--c-line,#D4ECFD)] space-y-2">
              <ShieldCheck className="w-6 h-6 text-[var(--c-blue-dark,#17639B)]" />
              <h3 className="font-heading font-black text-base text-[var(--c-navy,#0D4478)]">{x.title}</h3>
              <p className="text-xs text-[#55636F] leading-relaxed">{x.text}</p>
            </div>
          ))}
        </div>
      )
    }
    case "reviews": {
      const list = rows(p.items).filter((r) => r.name && r.comment)
      if (!list.length) return null
      return (
        <div className="container mx-auto">
          <Heading title={p.heading} icon={Star} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {list.map((r, i) => (
              <figure key={i} className="p-6 rounded-3xl bg-white border border-[var(--c-line,#D4ECFD)] space-y-3">
                <blockquote className="text-xs text-[var(--c-navy,#0D4478)] italic leading-relaxed">&ldquo;{r.comment}&rdquo;</blockquote>
                <figcaption className="text-xs font-bold text-[var(--c-navy,#0D4478)]">{r.name}<span className="block font-normal text-[11px] text-[#55636F]">{[r.detail, r.location].filter(Boolean).join(" · ")}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      )
    }
    case "gallery": {
      const list = rows(p.items).filter((g) => g.image)
      if (!list.length) return null
      return (
        <div className="container mx-auto space-y-6 text-center">
          <h2 key={p.heading} data-edit="heading" className="text-2xl font-heading font-black text-[var(--c-navy,#0D4478)]">{p.heading}</h2>
          {p.text && <p key={p.text} data-edit="text" className="text-sm text-[#55636F]">{p.text}</p>}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
            {list.map((g, i) => {
              const product = data.products.find((x) => x.id === g.productId)
              return (
                <div key={i} className="rounded-2xl overflow-hidden border border-[var(--c-line,#D4ECFD)] bg-white">
                  <div className="relative aspect-square"><Image src={g.image} alt={g.caption || g.handle || "Customer photo"} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" /></div>
                  <div className="p-3 space-y-1">
                    {g.handle && <p className="text-xs font-bold text-[var(--c-navy,#0D4478)]">{g.handle}</p>}
                    {g.caption && <p className="text-[11px] text-[#55636F]">{g.caption}</p>}
                    {product && <Link href={`/shop/${product.slug}`} className="text-[11px] font-bold text-[var(--c-pink,#C4336A)] underline">Shop {product.name}</Link>}
                  </div>
                </div>
              )
            })}
          </div>
          {p.link && <a href={safeLink(p.link)} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-[var(--c-blue-dark,#17639B)] underline">Follow us on Instagram</a>}
        </div>
      )
    }
    case "countdown": {
      const ends = Date.parse(`${p.ends}:00+06:00`)
      if (!ends || ends < Date.now()) return null
      return (
        <div className="container mx-auto">
          <div className="rounded-3xl bg-[var(--c-navy,#0D4478)] p-6 md:p-8 text-center text-white space-y-3">
            <h2 key={p.heading} data-edit="heading" className="font-heading text-xl md:text-2xl font-black">{p.heading}</h2>
            {p.text && <p key={p.text} data-edit="text" className="text-sm">{p.text}</p>}
            <Countdown ends={ends} />
            {p.button && <Link href={safeLink(p.link)} className="inline-flex min-h-11 items-center rounded-full bg-[var(--c-pink,#C4336A)] px-6 text-sm font-bold"><span key={p.button} data-edit="button">{p.button}</span></Link>}
          </div>
        </div>
      )
    }
    case "video": {
      const src = videoSrc(p.url)
      if (!src) return null
      return (
        <div className="container mx-auto max-w-4xl">
          <Heading title={p.heading} />
          <iframe src={src} title={p.heading || "Video"} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="aspect-video w-full rounded-3xl border border-[var(--c-line,#D4ECFD)]" />
        </div>
      )
    }
    case "notice": {
      const list = rows(p.items).filter((x) => x.text)
      if (!list.length) return null
      return (
        <div className="overflow-hidden bg-[var(--c-navy,#0D4478)] py-2 text-xs font-bold text-white">
          <div className="home-marquee flex w-max gap-12 px-6">
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1} className="flex min-w-[100vw] justify-around gap-12">
                {list.map((x, i) => <span key={i} className="whitespace-nowrap">{x.text}</span>)}
              </div>
            ))}
          </div>
        </div>
      )
    }
    case "faq": {
      const list = rows(p.items).filter((x) => x.q && x.a)
      if (!list.length) return null
      return (
        <div className="container mx-auto max-w-3xl">
          <Heading title={p.heading} />
          <div className="space-y-2">
            {list.map((x, i) => (
              <details key={i} className="rounded-2xl border border-[var(--c-line,#D4ECFD)] bg-white px-4">
                <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-[var(--c-navy,#0D4478)]">{x.q}</summary>
                <p className="pb-4 text-sm text-[#55636F] whitespace-pre-line">{x.a}</p>
              </details>
            ))}
          </div>
        </div>
      )
    }
    case "recent":
      return <HomeRecentlyViewed />
    default:
      return null
  }
}

export default function HomeSections({ data }: { data: HomeData }) {
  return (
    <>
      {data.layout.filter((s) => isShowing(s)).map((s, i) => {
        const content = body(s, data)
        if (!content) return null
        const space = s.space === "none" || s.type === "notice" ? "" : s.space === "large" ? "py-12 md:py-20" : s.bg ? "py-10 md:py-14" : i === 0 ? "pt-4 md:pt-6" : "pt-10 md:pt-14"
        const device = s.device === "phone" ? "md:hidden" : s.device === "desktop" ? "hidden md:block" : ""
        return (
          <section key={s.id} data-section={s.id} className={`${space} ${s.bg ? BG[s.bg] : ""} ${device}`}>
            {content}
          </section>
        )
      })}
      <div className="h-12" />
    </>
  )
}
