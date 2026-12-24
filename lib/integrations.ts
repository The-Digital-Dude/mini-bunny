import prisma from "@/lib/prisma"
import { INTEGRATION_FIELDS, INTEGRATION_KEYS, SECRET_MASK } from "@/lib/integrationFields"

/**
 * Reads integration credentials: value saved in Admin → Settings first, then the
 * environment variable as a fallback. Cached for 30 s to avoid a query per API call.
 */
const TTL_MS = 30_000
let cache: { at: number; map: Record<string, string> } | null = null

async function load(): Promise<Record<string, string>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.map
  let map: Record<string, string> = {}
  try {
    const rows = await prisma.setting.findMany({ where: { key: { in: INTEGRATION_KEYS } } })
    map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  } catch {
    // DB unavailable → fall back to env only
  }
  cache = { at: Date.now(), map }
  return map
}

export function clearIntegrationCache() {
  cache = null
}

export async function getIntegration(key: string): Promise<string> {
  const map = await load()
  const field = INTEGRATION_FIELDS.find((f) => f.key === key)
  return (map[key] || (field ? process.env[field.env] : "") || "").trim()
}

/** Every field for the settings screen. A saved secret comes back as a mask, never its value. */
export async function listIntegrationFields() {
  const map = await load()
  return Promise.all(
    INTEGRATION_FIELDS.map(async (f) => {
      const source = await getIntegrationSource(f.key)
      return { key: f.key, value: f.secret ? (map[f.key] ? SECRET_MASK : "") : map[f.key] || "", source }
    })
  )
}

/** Where a value currently comes from — shown in the settings screen. */
export async function getIntegrationSource(key: string): Promise<"settings" | "env" | "none"> {
  const map = await load()
  if (map[key]?.trim()) return "settings"
  const field = INTEGRATION_FIELDS.find((f) => f.key === key)
  return field && process.env[field.env]?.trim() ? "env" : "none"
}
