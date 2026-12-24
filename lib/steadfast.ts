import crypto from "crypto"
import { getIntegration } from "@/lib/integrations"

const BASE_URL = "https://portal.packzy.com/api/v1"

async function headers() {
  return {
    "Content-Type": "application/json",
    "Api-Key": await getIntegration("steadfast_api_key"),
    "Secret-Key": await getIntegration("steadfast_secret_key"),
  }
}

export interface SteadfastOrder {
  invoice: string
  recipient_name: string
  recipient_phone: string
  recipient_address: string
  cod_amount: number
  note?: string
  /** the rider delivers this parcel and brings the old item back */
  exchange?: boolean
}

export interface SteadfastConsignment {
  consignment_id: number
  tracking_code: string
  status: string
}

export async function createConsignment(order: SteadfastOrder): Promise<SteadfastConsignment> {
  const res = await fetch(`${BASE_URL}/create_order`, {
    method: "POST",
    headers: await headers(),
    body: JSON.stringify(order),
  })
  if (!res.ok) {
    const errorText = await res.text()
    throw new Error(`Steadfast create failed: ${res.status} - ${errorText}`)
  }
  const data = await res.json()
  return data.consignment
}

export async function getConsignmentStatus(consignmentId: string): Promise<{ status: string }> {
  const [kind, value] = consignmentId.includes(":") ? consignmentId.split(":") : ["CID", consignmentId]
  const by = kind === "INV" ? "status_by_invoice" : kind === "TRK" ? "status_by_trackingcode" : "status_by_cid"
  const res = await fetch(`${BASE_URL}/${by}/${encodeURIComponent(value)}`, { headers: await headers() })
  if (!res.ok) throw new Error(`Steadfast status failed: ${res.status}`)
  const data = await res.json()
  return { status: data.delivery_status }
}

export async function getConsignmentStatusByInvoice(invoice: string): Promise<{ status: string }> {
  const res = await fetch(`${BASE_URL}/status_by_invoice/${invoice}`, { headers: await headers() })
  if (!res.ok) throw new Error(`Steadfast status by invoice failed: ${res.status}`)
  const data = await res.json()
  return { status: data.delivery_status }
}

export async function getConsignmentStatusByTrackingCode(trackingCode: string): Promise<{ status: string }> {
  const res = await fetch(`${BASE_URL}/status_by_trackingcode/${trackingCode}`, { headers: await headers() })
  if (!res.ok) throw new Error(`Steadfast status by tracking code failed: ${res.status}`)
  const data = await res.json()
  return { status: data.delivery_status }
}

export async function getSteadfastBalance(): Promise<{ current_balance: number }> {
  const res = await fetch(`${BASE_URL}/get_balance`, { headers: await headers() })
  if (!res.ok) throw new Error(`Steadfast balance check failed: ${res.status}`)
  const data = await res.json()
  return { current_balance: Number(data.current_balance || 0) }
}

export async function bulkCreate(orders: SteadfastOrder[]): Promise<SteadfastConsignment[]> {
  const res = await fetch(`${BASE_URL}/create_order/bulk-order`, {
    method: "POST",
    headers: await headers(),
    body: JSON.stringify(orders),
  })
  if (!res.ok) throw new Error(`Steadfast bulk create failed: ${res.status}`)
  const data = await res.json()
  return data.consignment ?? []
}

/**
 * A webhook call is genuine only if it carries our webhook token, either as
 * "Authorization: Bearer <token>" or as an HMAC-SHA256 X-Signature of the body.
 * With no token configured every call is refused.
 */
export async function verifySteadfastWebhook(rawBody: string, headers: Headers): Promise<boolean> {
  const token = await getIntegration("steadfast_webhook_token")
  if (!token) return false

  const same = (a: string, b: string) => {
    const x = Buffer.from(a)
    const y = Buffer.from(b)
    return x.length === y.length && crypto.timingSafeEqual(x, y)
  }
  if (same(headers.get("authorization") || "", `Bearer ${token}`)) return true
  return same(headers.get("x-signature") || "", crypto.createHmac("sha256", token).update(rawBody).digest("hex"))
}

/** Delivery history of a phone number across Steadfast merchants. Null if not available. */
export async function checkSteadfastFraud(phone: string) {
  const h = await headers()
  if (!h["Api-Key"] || !h["Secret-Key"]) return null
  try {
    const res = await fetch(`${BASE_URL}/fraud_check/score/${phone}`, { headers: h, cache: "no-store", signal: AbortSignal.timeout(12_000) })
    if (!res.ok) return null
    const d = await res.json()
    const num = (v: unknown) => (typeof v === "number" ? v : null)
    return {
      deliveryRatio: num(d.delivery_ratio),
      cancellationRatio: num(d.cancellation_ratio),
      returnRatio: num(d.return_ratio),
      totalReports: Number(d.total_reports || 0),
      doubtful: !!d.doubtful_reports,
      categories: Array.isArray(d.fraud_categories) ? d.fraud_categories.map(String) : [],
      volume: d.volume_band ? String(d.volume_band) : null,
      level: d.level ? String(d.level) : null,
    }
  } catch {
    return null
  }
}

async function call(path: string, body?: unknown) {
  const h = await headers()
  if (!h["Api-Key"] || !h["Secret-Key"]) throw new Error("Add the Steadfast keys in Settings first")
  const res = await fetch(`${BASE_URL}${path}`, {
    method: body ? "POST" : "GET",
    headers: h,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  })
  const data = await res.json().catch(() => null)
  // success is 200 on some endpoints and 1 on others, so only an error code counts as failure
  if (!res.ok || !data || Number(data.status) >= 400) {
    throw new Error(data?.message || data?.error || `Steadfast answered ${res.status}`)
  }
  return data
}

export async function getPayouts(): Promise<any[]> {
  const data = await call("/payments")
  const list = data.payments || data.data || []
  return Array.isArray(list) ? list : []
}

export async function getPayoutParcels(paymentId: string | number): Promise<any[]> {
  const data = await call(`/payments/${encodeURIComponent(String(paymentId))}`)
  return data.payment?.consignments || data.consignments || []
}

export async function getReturnRequests(): Promise<any[]> {
  return (await call("/get_return_requests")).data || []
}

export const createPickupRequest = (pickup_address: string, note: string, phone: string) =>
  call("/create_pickup_request", { pickup_address, note, ...(phone ? { phone } : {}) })

export const createReturnRequest = (consignment_id: string, reason: string) =>
  call("/create_return_request", { consignment_id, reason })
