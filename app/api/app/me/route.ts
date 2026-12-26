import { NextResponse } from "next/server"
import { requireOrderStaff } from "@/lib/adminAuth"

/** Who is signed in to the app. Customers are refused. */
export async function GET() {
  const { error, session } = await requireOrderStaff()
  if (error) return error
  return NextResponse.json({ name: session!.user.name, email: session!.user.email, role: session!.user.role })
}
