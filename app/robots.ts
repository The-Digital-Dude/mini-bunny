import { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/feed"],
        disallow: ["/admin", "/print/", "/api/", "/checkout", "/account", "/order/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
