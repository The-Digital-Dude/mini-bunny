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
