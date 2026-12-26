import { getContent } from "@/lib/siteContentServer"
import ContentPage from "@/components/store/ContentPage"
import { getPageOverride } from "@/lib/pageOverride"
import { Metadata } from "next"
import SizeGuideAssistant from "@/components/store/SizeGuideAssistant"
import MultiDepartmentGuide from "@/components/store/MultiDepartmentGuide"
import { Sparkles, Heart, ShieldCheck, Truck, RotateCcw } from "lucide-react"

export const metadata: Metadata = {
  title: "Baby Size & Department Buying Guide",
  description: "Find the perfect fit for baby clothing, sleepwear, bottle nipples and carriers.",
}

export const revalidate = 300

export default async function SizeGuidePage() {
  const custom = await getPageOverride("size-guide")
  if (custom) return <ContentPage title={custom.title} content={custom.content} />
  const content = await getContent("sizes")
  return (
    <div className="pb-20 bg-[var(--c-bg,#F8FCFF)]">
      {/* Hero */}
      <div className="bg-[var(--c-navy,#0D4478)] text-white py-16 md:py-20 px-4 text-center relative overflow-hidden">
        <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-[var(--c-blue,#1F74B2)]/20 blur-2xl" />
        <div className="absolute -bottom-12 -right-12 w-48 h-48 rounded-full bg-[var(--c-pink-light,#F3849B)]/20 blur-2xl" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-[#FFCCD5] font-bold text-xs uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            Fit & Buying Guide
          </div>
          <h1 className="text-3xl md:text-5xl font-heading font-extrabold tracking-tight">
            Baby & Kids Buying Guide
          </h1>
          <p className="text-white/80 text-xs md:text-sm font-medium max-w-xl mx-auto leading-relaxed">
            Babies grow quickly! Explore clothing size charts, room temperature swaddle TOG ratings, feeding nipple flow stages, and carrier ergonomics.
          </p>
        </div>
      </div>

      <div className="container mx-auto py-10 max-w-4xl space-y-12 -mt-6 relative z-20">
        {/* Interactive Baby Assistant */}
        <SizeGuideAssistant />

        {/* Multi-Department Tabbed Guide */}
        <MultiDepartmentGuide content={content} />

        {/* How to Measure Your Baby */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-blue-dark,#17639B)] pb-2 border-b border-[var(--c-line,#D4ECFD)] flex items-center gap-2">
            <span>📏</span> How to Measure Your Baby
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#55636F]">
            {content.measure.map((m: any, i: number) => (
              <div key={i} className="flex gap-2.5 p-4 bg-white border border-[var(--c-line,#D4ECFD)] rounded-2xl shadow-2xs">
                <span className="font-bold text-[var(--c-navy,#0D4478)] shrink-0">{m.title}:</span>
                <span>{m.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Parent Sizing Guarantee */}
        <div className="bg-[#F3FAFF] border border-[var(--c-line,#D4ECFD)] rounded-3xl p-6 md:p-8 text-xs text-[#55636F] space-y-3 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-[var(--c-navy,#0D4478)] text-sm">
            <Heart className="w-4 h-4 text-[var(--c-pink,#C4336A)] fill-[var(--c-pink-light,#F3849B)]" />
            <span>Mini Bunny Parent Guarantee & Sizing Tip</span>
          </div>
          <p className="leading-relaxed">
            {content.sizingTip}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[var(--c-navy,#0D4478)] font-bold text-xs">
            <div className="flex items-center gap-2 bg-white p-3 rounded-2xl border border-[var(--c-line,#D4ECFD)]">
              <RotateCcw className="w-4 h-4 text-[var(--c-blue-dark,#17639B)] shrink-0" />
              <span>7-Day Size Exchange</span>
            </div>
            <div className="flex items-center gap-2 bg-white p-3 rounded-2xl border border-[var(--c-line,#D4ECFD)]">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Ask us about fabrics</span>
            </div>
            <div className="flex items-center gap-2 bg-white p-3 rounded-2xl border border-[var(--c-line,#D4ECFD)]">
              <Truck className="w-4 h-4 text-[var(--c-pink,#C4336A)] shrink-0" />
              <span>Delivery across Bangladesh</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
