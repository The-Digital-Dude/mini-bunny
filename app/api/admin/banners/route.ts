import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { withStoreRevalidate } from "@/lib/revalidateStore"
import { HERO_SLIDES_KEY, parseHeroSlides } from "@/lib/heroSlides"

async function PUT_handler(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const body = await req.json()
    if (!Array.isArray(body.slides) || body.slides.length > 10) {
      return NextResponse.json({ error: "Send up to 10 slides" }, { status: 400 })
    }
    const value = JSON.stringify(parseHeroSlides(JSON.stringify(body.slides)))
    await prisma.setting.upsert({ where: { key: HERO_SLIDES_KEY }, update: { value }, create: { key: HERO_SLIDES_KEY, value } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to save" }, { status: 500 })
  }
}

export const PUT = withStoreRevalidate(PUT_handler)
