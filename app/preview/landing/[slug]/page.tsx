import { notFound } from "next/navigation"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { getLanding, landingData } from "@/lib/landingServer"
import { parseDesign } from "@/lib/design"
import { FONT_FAMILIES } from "@/lib/designFonts"
import { DesignProvider } from "@/components/store/Design"
import LivePreview from "./LivePreview"

export const dynamic = "force-dynamic"
export const metadata = { title: "Landing page preview", robots: { index: false, follow: false } }

/** The page being edited, shown inside the editor. Admins only. */
export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  if ((await requireAdmin()).error) notFound()
  const { slug } = await params
  const page = await getLanding(slug)
  const data = page && (await landingData(slug, page))
  if (!data) return <p className="p-6 text-sm">Choose a product that is active and has stock, then Save.</p>
  const design = await prisma.setting.findUnique({ where: { key: "design" } })
  return (
    <DesignProvider value={parseDesign(design?.value)} fonts={FONT_FAMILIES}>
      <div className="w-full overflow-x-hidden bg-[var(--c-bg,#F8FCFF)]">
        <LivePreview data={{ ...data, fonts: FONT_FAMILIES }} />
      </div>
    </DesignProvider>
  )
}
