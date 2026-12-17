import ContentPage from "@/components/store/ContentPage"
import { getPageOverride, getSupport } from "@/lib/pageOverride"
export const metadata = {
  title: "About Us — Mini Bunny",
  description: "The story behind Mini Bunny — baby and kids clothing in Bangladesh.",
}

export const revalidate = 300

export default async function AboutPage() {
  const custom = await getPageOverride("about")
  if (custom) return <ContentPage title={custom.title} content={custom.content} />
  const { email } = await getSupport()
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 prose prose-sm">
      <h1>About Mini Bunny</h1>

      <p className="lead">
        Mini Bunny is a baby and kids store in Bangladesh, with clothing, essentials and gifts for little ones.
      </p>

      <h2>Get in Touch</h2>
      <p>
        Have questions or need assistance picking the right size? Visit our <a href="/contact">contact page</a>
        {email && <> or email us at <a href={`mailto:${email}`}>{email}</a></>}.
      </p>
    </div>
  )
}
