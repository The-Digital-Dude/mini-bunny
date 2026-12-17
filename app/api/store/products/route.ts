import { NextRequest, NextResponse } from "next/server"
import { getStoreProducts } from "@/lib/storeProducts"

export async function GET(req: NextRequest) {
  return NextResponse.json(await getStoreProducts(req.nextUrl.searchParams))
}
