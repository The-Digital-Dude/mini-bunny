import { getIntegration } from "@/lib/integrations"

const PRODUCTION = "https://developers.carrybee.com"

export async function carrybeeRequest(path: string, body?: unknown) {
  const [base, id, secret, context] = await Promise.all(
    ["carrybee_base_url", "carrybee_client_id", "carrybee_client_secret", "carrybee_client_context"].map((k) => getIntegration(k))
  )
  if (!id || !secret || !context) throw new Error("Add the Carrybee keys in Settings → Delivery & Tax first")
  const res = await fetch(`${(base || PRODUCTION).replace(/\/+$/, "")}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Client-ID": id, "Client-Secret": secret, "Client-Context": context, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json.error) {
    const fields = json.causes ? ` (${Object.keys(json.causes).join(", ")})` : ""
    throw new Error(`Carrybee: ${json.message || res.status}${fields}`)
  }
  return json.data
}

export const carrybeeStores = async (): Promise<{ id: string; name: string }[]> =>
  (await carrybeeRequest("/api/v2/stores"))?.stores ?? []
