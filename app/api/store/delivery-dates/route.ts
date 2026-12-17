import { NextRequest, NextResponse } from "next/server"
import { deliveryDates } from "@/lib/deliveryDates"

export async function GET(req: NextRequest) {
  return NextResponse.json({ dates: await deliveryDates(req.nextUrl.searchParams.get("district") || undefined).catch(() => null) })
}
