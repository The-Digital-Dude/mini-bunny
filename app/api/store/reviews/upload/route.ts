import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { createAdminClient } from "@/lib/supabase"
import { cdnUrl } from "@/lib/cdn"

const MAX_BYTES = 5 * 1024 * 1024
const BUCKET = "product-images"
const ALLOWED_EXT = ["jpg", "jpeg", "png", "webp", "avif"]

// Photo upload for review authors. Any signed-in customer may upload images only.
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in to upload photos" }, { status: 401 })

  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photo must be under 5 MB" }, { status: 400 })

    const ext = file.name.split(".").pop()?.toLowerCase() || ""
    if (!file.type.startsWith("image/") || !ALLOWED_EXT.includes(ext)) {
      return NextResponse.json({ error: "Only JPG, PNG, WEBP or AVIF images are allowed" }, { status: 400 })
    }

    const raw = Buffer.from(await file.arrayBuffer())
    let data = raw
    let contentType = "image/jpeg"
    let outExt = "jpg"
    try {
      const sharp = (await import("sharp")).default
      data = await sharp(raw).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
      contentType = "image/webp"
      outExt = "webp"
    } catch {
      // keep original bytes if sharp is unavailable
    }

    const filename = `reviews/${session.user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${outExt}`
    const supabase = createAdminClient()
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(filename, data, { contentType, upsert: false, cacheControl: "31536000" })
    if (upErr) throw upErr
    const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(filename)
    return NextResponse.json({ url: cdnUrl(publicUrl) })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Upload failed" }, { status: 500 })
  }
}
