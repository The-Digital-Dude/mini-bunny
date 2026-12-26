import { NextResponse } from "next/server"
import { requireOrderStaff } from "@/lib/adminAuth"
import { DISTRICTS_BY_DIVISION } from "@/lib/bangladeshAddress"

export async function GET() {
  const { error } = await requireOrderStaff()
  if (error) return error
  return NextResponse.json(DISTRICTS_BY_DIVISION)
}
