import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { sendSms, smsConfigured } from "@/lib/sms"

// Sends one test text so the admin can confirm the SMS credentials work.
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const { phone } = await req.json().catch(() => ({ phone: "" }))
  if (!/^(\+?88)?01\d{9}$/.test(String(phone || "").replace(/\s|-/g, ""))) {
    return NextResponse.json({ error: "Enter a valid Bangladesh mobile number (01XXXXXXXXX)" }, { status: 400 })
  }
  if (!(await smsConfigured())) {
    return NextResponse.json({ error: "Save the SMS API key and sender ID first" }, { status: 400 })
  }
  const ok = await sendSms(String(phone), "Mini Bunny: test message. SMS order updates are working.")
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "The SMS gateway rejected the message. Check the API key, sender ID and balance." }, { status: 502 })
}
