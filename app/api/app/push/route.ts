import { NextResponse } from "next/server"
import { requireOrderStaff } from "@/lib/adminAuth"
import { removeAppToken, saveAppToken } from "@/lib/appPush"

/** The app tells us which phone to notify for the signed-in person. */
export async function POST(req: Request) {
  const { session, error } = await requireOrderStaff()
  if (error) return error
  const { token } = await req.json().catch(() => ({ token: null }))
  const ok = await saveAppToken(token, (session.user as any).id)
  return ok ? NextResponse.json({ ok }) : NextResponse.json({ error: "Not a phone token" }, { status: 400 })
}

export async function DELETE(req: Request) {
  const { error } = await requireOrderStaff()
  if (error) return error
  const { token } = await req.json().catch(() => ({ token: null }))
  await removeAppToken(token)
  return NextResponse.json({ ok: true })
}
