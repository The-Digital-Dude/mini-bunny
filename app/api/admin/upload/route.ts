import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { createAdminClient } from "@/lib/supabase"
import { cdnUrl } from "@/lib/cdn"

const ALLOWED_BUCKETS = ["product-images", "category-images", "brand-images", "bundle-images", "blog-images", "banner-images"]
const MAX_WIDTH = 1200
const WEBP_QUALITY = 82

async function compressToWebP(buffer: ArrayBuffer, maxWidth = MAX_WIDTH, quality = WEBP_QUALITY): Promise<{ data: Buffer; contentType: string; ext: string }> {
  const sharp = (await import("sharp")).default
  const data = await sharp(Buffer.from(buffer))
    .rotate() // phone photos carry their rotation as a tag
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality })
    .toBuffer()
  return { data, contentType: "image/webp", ext: "webp" }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const supabase = createAdminClient()

    const formData = await req.formData()
    const file = formData.get("file") as File
    const bucketParam = (formData.get("bucket") as string | null)?.trim()
    const BUCKET = bucketParam && ALLOWED_BUCKETS.includes(bucketParam) ? bucketParam : "product-images"

    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets()
    const exists = buckets?.some(b => b.name === BUCKET)
    if (!exists) {
      await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: 5242880 })
    }
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
    if (ext === "heic" || ext === "heif") {
      return NextResponse.json({ error: "iPhone HEIC photos cannot be used. Send it as JPG, or take a screenshot of it." }, { status: 400 })
    }
    const allowed = ["jpg", "jpeg", "jfif", "png", "webp", "avif", "gif"]
    if (!allowed.includes(ext)) {
      return NextResponse.json({ error: "Only JPG, PNG, WEBP, AVIF or GIF pictures can be used" }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const { data: compressed, contentType: compressedType, ext: compressedExt } = await compressToWebP(arrayBuffer, ...(BUCKET === "banner-images" ? [1920, 88] as const : []))

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${compressedExt}`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filename, compressed, { contentType: compressedType, upsert: false, cacheControl: "31536000" })

    if (uploadError) throw uploadError

    const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(filename)

    return NextResponse.json({ url: cdnUrl(publicUrl) })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
