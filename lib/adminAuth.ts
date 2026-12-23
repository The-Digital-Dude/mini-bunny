import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function requireAdmin() {
  const session = await auth()
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }), session: null }
  }
  if ((session.user as any).role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }), session: null }
  }
  return { session, error: null }
}

/** For the few order actions staff may take. Everything else stays requireAdmin. */
export async function requireOrderStaff() {
  const session = await auth()
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }), session: null }
  }
  if (!["ADMIN", "STAFF"].includes(session.user.role)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }), session: null }
  }
  return { session, error: null }
}
