import OfferBanner from "@/components/store/OfferBanner"
import HomeSections from "@/components/store/home/HomeSections"
import { loadHome } from "@/components/store/home/load"

export const revalidate = 300 // ISR: revalidate homepage every 5 minutes

export const metadata = {
  title: "Mini Bunny — Premium Baby & Kids Boutique | Made with Love for Little Ones",
  description: "Baby and kids clothing, essentials and gifts with delivery across Bangladesh.",
}

export default async function StoreHomepage() {
  const data = await loadHome("live")
  return (
    <div className="w-full bg-[#F8FCFF] text-[#0D4478] overflow-x-hidden">
      <OfferBanner />
      <HomeSections data={data} />
    </div>
  )
}
