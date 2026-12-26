import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { getContent } from "@/lib/siteContentServer"

export const revalidate = 300

export default async function LookbookPage() {
  const c = await getContent("lookbook")
  const looks = c.looks.filter((l: any) => l.image)
  return (
    <div>
      <div className="relative min-h-[40vh] flex items-end overflow-hidden bg-[var(--c-navy,#0D4478)]">
        {c.heroImage && <img src={c.heroImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" />}
        <div className="relative z-10 px-8 md:px-16 py-12 text-white">
          {c.eyebrow && <p className="text-[#BCE3FB] font-bold tracking-[0.2em] text-xs uppercase mb-3">{c.eyebrow}</p>}
          <h1 className="text-4xl md:text-6xl font-heading font-bold leading-none mb-4">{c.title}</h1>
          {c.subtitle && <p className="text-lg text-white/85 max-w-md">{c.subtitle}</p>}
        </div>
      </div>
      <div className="container mx-auto py-16">
        {looks.length === 0 ? (
          <p className="text-center text-bunny-text-muted">New looks are coming soon. <Link href="/shop" className="underline">Browse the shop</Link></p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {looks.map((look: any, i: number) => (
              <Link key={i} href={look.link || "/shop"} className="group relative aspect-[3/4] overflow-hidden rounded-2xl block bg-bunny-muted shadow-sm">
                <img src={look.image} alt={look.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  {look.subtitle && <p className="text-xs font-bold uppercase tracking-widest text-[#BCE3FB] mb-1">{look.subtitle}</p>}
                  <h2 className="text-2xl font-heading font-bold mb-3">{look.title}</h2>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest border-b border-white/50 pb-0.5">
                    Shop this look <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
