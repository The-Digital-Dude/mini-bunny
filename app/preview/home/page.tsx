import { notFound } from "next/navigation"
import { requireAdmin } from "@/lib/adminAuth"
import prisma from "@/lib/prisma"
import { parseDesign } from "@/lib/design"
import { FONT_FAMILIES } from "@/lib/designFonts"
import { DesignProvider } from "@/components/store/Design"
import LivePreview from "@/components/store/home/LivePreview"
import { loadHome } from "@/components/store/home/load"

export const dynamic = "force-dynamic"
export const metadata = { title: "Homepage preview", robots: { index: false, follow: false } }

/** The draft homepage, shown inside the builder. Admins only. */
export default async function HomePreview() {
  const { error } = await requireAdmin()
  if (error) notFound()
  const { inCategory: _, ...data } = await loadHome("draft") // functions cannot be sent to the browser
  const design = await prisma.setting.findUnique({ where: { key: "design" } })
  return (
    <DesignProvider value={parseDesign(design?.value)} fonts={FONT_FAMILIES}>
    <div className="w-full bg-[var(--c-bg,#F8FCFF)] text-[var(--c-navy,#0D4478)] overflow-x-hidden">
      <LivePreview data={data} />
    </div>
    </DesignProvider>
  )
}
