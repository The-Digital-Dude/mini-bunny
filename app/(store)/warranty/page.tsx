import ContentPage from "@/components/store/ContentPage"
import { getPageOverride, getSupport } from "@/lib/pageOverride"
export const metadata = {
  title: "Quality & Exchange Policy — Mini Bunny",
  description: "Our baby clothing quality guarantee and exchange policy.",
}

export const revalidate = 300

export default async function WarrantyPage() {
  const custom = await getPageOverride("warranty")
  if (custom) return <ContentPage title={custom.title} content={custom.content} />
  const { email } = await getSupport()
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 prose prose-sm">
      <h1>Quality Guarantee & Exchanges</h1>

      <h2>Pure Cotton & Safety Guarantee</h2>
      <p>
        Every Mini Bunny piece is crafted with utmost love and care. If your item has any stitching defect or snap failure, we'll replace it
        free of charge within <strong>30 days</strong> of delivery.
      </p>

      <h2>7-Day Size Exchanges</h2>
      <p>
        We know babies grow fast! We accept size exchanges within <strong>7 days</strong> of delivery for unused, unwashed items in their original
        packaging with tags intact.
      </p>

      <h2>How to Initiate an Exchange</h2>
      <p>
        Request a return from My Account, or <a href="/contact">contact us</a> with your order number and photos of the item.
      </p>

      <h2>Hygiene & Safety Exclusions</h2>
      <ul>
        <li>For baby hygiene, washed or worn items cannot be returned or exchanged.</li>
        <li>Pacifiers, teething accessories, or customized items are non-returnable.</li>
        <li>Damage caused by high-temperature washing or harsh bleaching agents is not covered.</li>
      </ul>

      <h2>Contact Support</h2>
      <p>
        {email ? <>Email: <a href={`mailto:${email}`}>{email}</a></> : <a href="/contact">Contact us</a>}
      </p>
    </div>
  )
}
