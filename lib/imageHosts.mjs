/**
 * The only websites pictures may be resized from: our own storage, our CDN and Unsplash.
 * Anything wider lets strangers spend our image-resizing allowance.
 */
const host = (url, fallback) => {
  try { return new URL(url).hostname } catch { return fallback }
}

export const IMAGE_HOSTS = [...new Set([
  host(process.env.NEXT_PUBLIC_SUPABASE_URL, "mjkrvbtqbfomhfqjhbny.supabase.co"),
  host(process.env.NEXT_PUBLIC_CDN_URL, "cdn.minibunnybd.com"),
  "cdn.minibunny.com",
  "images.unsplash.com",
])]
