import { API_URL } from "./config"
import { supabase } from "./supabase"

/** Call the website's API as the signed-in person. */
export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession()
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error("No internet connection")
  }
  const out = await res.json().catch(() => null)
  if (!res.ok || out === null) throw new Error(out?.error || `Something went wrong (${res.status})`)
  return out as T
}

/** Upload one photo. XMLHttpRequest is used because it sends files straight from the phone's storage. */
export async function uploadPhoto(uri: string): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const form = new FormData()
  form.append("file", { uri, name: "photo.jpg", type: "image/jpeg" } as any)
  form.append("bucket", "product-images")
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open("POST", `${API_URL}/api/admin/upload`)
    x.setRequestHeader("Authorization", `Bearer ${data.session?.access_token ?? ""}`)
    x.timeout = 60_000
    x.onload = () => {
      try {
        const out = JSON.parse(x.responseText)
        if (x.status < 300 && out.url) resolve(out.url)
        else reject(new Error(out.error || "Photo not uploaded"))
      } catch {
        reject(new Error(`Photo not uploaded (${x.status})`))
      }
    }
    x.onerror = x.ontimeout = () => reject(new Error("No internet connection"))
    x.send(form)
  })
}
