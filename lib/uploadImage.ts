/**
 * Upload a picture from the admin. Large photos are shrunk in the browser first, because
 * the host refuses requests over about 4.5 MB before our code ever sees them.
 */
async function shrink(file: File): Promise<File> {
  if (file.size < 1_500_000) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9))
    if (!blob || blob.size >= file.size) return file
    const ext = blob.type === "image/webp" ? "webp" : "png"
    return new File([blob], `${file.name.replace(/\.\w+$/, "")}.${ext}`, { type: blob.type })
  } catch {
    return file
  }
}

/** Returns the address of the saved picture, or throws with a message fit to show. */
export async function uploadImage(file: File, bucket?: string): Promise<string> {
  if (/\.(heic|heif)$/i.test(file.name)) throw new Error("iPhone HEIC photos cannot be used. Send it as JPG, or take a screenshot of it.")
  if (!file.type.startsWith("image/")) throw new Error("Only picture files can be uploaded")
  const small = await shrink(file)
  if (small.size > 4_000_000) throw new Error(`${file.name} is too large. Use a JPG under 4 MB.`)
  const body = new FormData()
  body.append("file", small)
  if (bucket) body.append("bucket", bucket)
  const res = await fetch("/api/admin/upload", { method: "POST", body })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.url) throw new Error(data.error || "Upload failed")
  return data.url
}
