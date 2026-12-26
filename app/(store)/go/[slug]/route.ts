import { NextRequest, NextResponse } from "next/server"
import { getLanding } from "@/lib/landingServer"

/** Ad link for testing two landing pages: half the visitors see each, and each visitor keeps theirs. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await getLanding(slug)
  const rival = page?.testWith ? await getLanding(page.testWith) : null
  const options = rival?.published === "Live" && page?.published === "Live" ? [slug, page.testWith] : [slug]
  const cookie = `ab_${slug}`
  const before = req.cookies.get(cookie)?.value
  const pick = before && options.includes(before) ? before : options[Math.floor(Math.random() * options.length)]
  const url = req.nextUrl.clone() // keeps utm and fbclid
  url.pathname = `/l/${pick}`
  const res = NextResponse.redirect(url, 307)
  res.cookies.set(cookie, pick, { maxAge: 30 * 86_400, sameSite: "lax", path: "/" })
  res.headers.set("Cache-Control", "no-store")
  return res
}
