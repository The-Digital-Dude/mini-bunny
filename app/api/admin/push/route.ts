import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { sendPush } from "@/lib/push"

export const maxDuration = 60

export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  const body = await req.json().catch(() => ({}))
  const title = String(body.title || "").trim().slice(0, 60)
  const text = String(body.body || "").trim().slice(0, 160)
  // a page on this shop only
  const url = /^\/(?!\/)/.test(String(body.url || "")) ? String(body.url).slice(0, 200) : "/"
  if (!title || !text) return NextResponse.json({ error: "Write a title and a message" }, { status: 400 })
  return NextResponse.json(await sendPush({ title, body: text, url }))
}
