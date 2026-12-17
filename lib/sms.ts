import { normalizeBDPhone } from "@/lib/whatsapp"
import { getIntegration } from "@/lib/integrations"

/**
 * SMS sender for Bangladesh gateways with a BulkSMSBD-style HTTP API.
 * Configure in Admin → Settings → Integrations (SMS_API_KEY / SMS_SENDER_ID env vars still work as a fallback).
 * Without them this is a no-op that returns false, so callers can fall back.
 */
const DEFAULT_SMS_API_URL = "http://bulksmsbd.net/api/smsapi"

export async function smsConfigured(): Promise<boolean> {
  return !!((await getIntegration("sms_api_key")) && (await getIntegration("sms_sender_id")))
}

export async function sendSms(phone: string, message: string): Promise<boolean> {
  if (!phone || !(await smsConfigured())) return false
  try {
    const SMS_API_URL = (await getIntegration("sms_api_url")) || DEFAULT_SMS_API_URL
    const body = new URLSearchParams({
      api_key: await getIntegration("sms_api_key"),
      senderid: await getIntegration("sms_sender_id"),
      number: normalizeBDPhone(phone),
      message,
    })
    const res = await fetch(SMS_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return false
    // BulkSMSBD answers with { response_code: 202 } on success
    const data: any = await res.json().catch(() => null)
    return data ? Number(data.response_code) === 202 : true
  } catch {
    return false
  }
}

const STATUS_TEXT: Record<string, string> = {
  CONFIRMED: "has been confirmed",
  PROCESSING: "is being prepared",
  SHIPPED: "has been shipped",
  DELIVERED: "was delivered. Thank you for shopping with us",
  CANCELLED: "has been cancelled",
}

export function buildOrderStatusSms(orderNumber: string, status: string, trackingCode?: string | null): string | null {
  const text = STATUS_TEXT[status]
  if (!text) return null
  const track = status === "SHIPPED" && trackingCode ? ` Tracking: ${trackingCode}.` : ""
  return `Mini Bunny: Your order ${orderNumber} ${text}.${track}`
}
