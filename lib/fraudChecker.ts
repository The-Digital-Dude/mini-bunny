// Multi-courier delivery record (Steadfast, Pathao, RedX, Carrybee, Paperfly) from the
// Free Courier Fraud Screening API. Only ever called when an admin presses Check.
import { getIntegration } from "@/lib/integrations"

const DEFAULT_BASE_URL = "https://fraudchecker.smartposbd.com"

export type FraudNetworkReport = {
  score: number | null
  status: string
  total: number
  success: number
  cancel: number
  unresolvedReports: number
  reports: { title: string; type: string; status: string; url: string; courier: string }[]
  couriers: { courier: string; total: number; success: number; cancel: number; delivered: number }[]
}

async function call(path: string) {
  const key = await getIntegration("fraud_api_key")
  if (!key) return { error: "No API key saved. Add it in Settings → Courier." }
  const base = ((await getIntegration("fraud_api_base_url")) || DEFAULT_BASE_URL).replace(/\/+$/, "")
  const domain = await getIntegration("fraud_api_domain")
  try {
    const res = await fetch(`${base}${path}`, {
      headers: { Accept: "application/json", "X-API-KEY": key, ...(domain && { "X-Domain": domain }) },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    })
    if (res.status === 401) return { error: "The API key was rejected." }
    if (res.status === 403) return { error: "The key is locked to another website, or switched off." }
    if (res.status === 429) return { error: "Lookup limit reached. Try again later." }
    if (!res.ok) return { error: `The fraud service answered ${res.status}.` }
    return { data: await res.json() }
  } catch {
    return { error: "The fraud service did not answer." }
  }
}

export async function checkFraudNetwork(phone: string): Promise<{ report: FraudNetworkReport | null; error?: string }> {
  const { data, error } = await call(`/api/v1/fraud-check/${phone}`)
  if (!data) return { report: null, error }
  return {
    report: {
      score: data.score != null && Number.isFinite(Number(data.score)) ? Number(data.score) : null,
      status: String(data.status || ""),
      total: Number(data.total_parcel || 0),
      success: Number(data.success_parcel || 0),
      cancel: Number(data.cancel_parcel || 0),
      unresolvedReports: Number(data.unresolved_reports || 0),
      reports: (Array.isArray(data.community_reports) ? data.community_reports : []).slice(0, 5).map((r: any) => ({
        title: String(r.title || "Report"),
        type: String(r.incident_type || ""),
        status: String(r.status || ""),
        // only ordinary web links are ever turned into a link
        url: /^https:\/\//.test(r.report_url) ? r.report_url : "",
        courier: String(r.courier_name || ""),
      })),
      couriers: Object.entries<any>(data.response || {})
        .filter(([, v]) => v && v.status !== false && v.data)
        .map(([courier, v]) => ({
          courier,
          total: Number(v.data.total || 0),
          success: Number(v.data.success || 0),
          cancel: Number(v.data.cancel || 0),
          delivered: Number(v.data.deliveredPercentage || 0),
        })),
    },
  }
}

/** Remaining monthly lookups. Also proves the key works, without using one. */
export async function fraudQuota(): Promise<{ total?: number; remaining?: number; error?: string }> {
  const { data, error } = await call("/api/v1/quota")
  if (!data) return { error }
  return { total: Number(data.data?.total), remaining: Number(data.data?.remaining) }
}
