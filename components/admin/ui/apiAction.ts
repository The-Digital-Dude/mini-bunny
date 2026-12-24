import { toast } from "sonner"

export interface ApiActionOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  /** sent as JSON; a FormData is sent as it is */
  body?: unknown
  /** toast shown when the server accepted */
  success?: string
  /** used when the server gives no message of its own */
  error?: string
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string }

/** fetch + res.ok check + toast. Never throws. */
export async function apiAction<T = any>(url: string, { method = "POST", body, success, error = "Something went wrong. Nothing was saved." }: ApiActionOptions = {}): Promise<ApiResult<T>> {
  try {
    const form = typeof FormData !== "undefined" && body instanceof FormData
    const res = await fetch(url, {
      method,
      ...(body === undefined ? {} : form ? { body: body as FormData } : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      const message = (typeof data?.error === "string" && data.error) || (typeof data?.message === "string" && data.message) || error
      toast.error(message)
      return { ok: false, error: message }
    }
    if (success) toast.success(success)
    return { ok: true, data: data as T }
  } catch {
    toast.error("Could not reach the server. Check your connection and try again.")
    return { ok: false, error: "network" }
  }
}
