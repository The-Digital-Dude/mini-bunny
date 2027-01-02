import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"

// Product catalogue for Google Merchant Center and Facebook/Instagram Catalogue.
// Built from the database on request, so it follows admin changes.
export const dynamic = "force-dynamic"

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com").replace(/\/$/, "")
const BRANDS = ["Philips Avent", "Tommee Tippee", "Momeasy", "Aveeno", "Aquaphor", "Chicco", "Intex", "Mastela", "Sudocrem", "Kidlon", "Dodoto"]

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;")

const plain = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()

export async function GET() {
  const [products, storeRow] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        brand: true,
        images: { orderBy: { sortOrder: "asc" } },
        category: { include: { parent: true } },
        variants: true,
      },
    }),
    prisma.setting.findUnique({ where: { key: "store_name" } }),
  ])
  const storeName = storeRow?.value || "Mini Bunny"
  const absolute = (url: string) => (url.startsWith("/") ? SITE_URL + url : url)

  // One entry per option, grouped by product so ads and listings can show them together.
  // The Meta Pixel reports product IDs as `product_group`, which match item_group_id.
  const items = products.flatMap((p) => {
    if (!p.images.length) return []
    const brand = p.brand?.name || BRANDS.find((b) => p.name.toLowerCase().includes(b.toLowerCase())) || storeName
    const type = [p.category?.parent?.name, p.category?.name].map((n) => n?.trim()).filter(Boolean).join(" > ") || "Baby Products"
    const description = esc(plain(p.description || p.name).slice(0, 5000))

    return p.variants.map((v) => {
      const size = v.size === "One Size" ? "" : v.size
      const color = v.color === "Default" ? "" : v.color
      const label = [size, color].filter(Boolean).join(" / ")
      const image = p.images.find((i) => i.alt === label) ?? p.images[0]
      const price = Number(v.price ?? p.price)
      const was = Number(v.comparePrice ?? (price === Number(p.price) ? p.comparePrice : 0) ?? 0)
      const link = `${SITE_URL}/shop/${encodeURIComponent(p.slug)}${p.variants.length > 1 ? `?v=${v.id}` : ""}`

      return `    <item>
      <g:id>${esc(v.id)}</g:id>
      <g:item_group_id>${esc(p.id)}</g:item_group_id>
      <g:title>${esc((label ? `${p.name} - ${label}` : p.name).slice(0, 150))}</g:title>
      <g:description>${description}</g:description>
      <g:link>${esc(link)}</g:link>
      <g:image_link>${esc(absolute(image.url))}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${v.stock > 0 ? "in stock" : "out of stock"}</g:availability>
      <g:price>${(was > price ? was : price).toFixed(2)} BDT</g:price>${was > price ? `
      <g:sale_price>${price.toFixed(2)} BDT</g:sale_price>` : ""}
      <g:brand>${esc(brand)}</g:brand>
      <g:product_type>${esc(type)}</g:product_type>${color ? `
      <g:color>${esc(color)}</g:color>` : ""}${size ? `
      <g:size>${esc(size)}</g:size>` : ""}
      <g:identifier_exists>no</g:identifier_exists>
    </item>`
    })
  })

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${esc(storeName)}</title>
    <link>${SITE_URL}</link>
    <description>${esc(storeName)} product feed</description>
${items.join("\n")}
  </channel>
</rss>`

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=3600" },
  })
}
