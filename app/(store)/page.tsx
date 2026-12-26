import OfferBanner from "@/components/store/OfferBanner"
import HomeSections from "@/components/store/home/HomeSections"
import { loadHome } from "@/components/store/home/load"

export const revalidate = 300 // ISR: revalidate homepage every 5 minutes

// title and description come from Settings → Marketing & SEO (root layout)
export default async function StoreHomepage() {
  const data = await loadHome("live")
  return (
    <div className="w-full bg-[var(--c-bg,#F8FCFF)] text-[var(--c-navy,#0D4478)] overflow-x-hidden">
      <OfferBanner />
      <HomeSections data={data} />
    </div>
  )
}
