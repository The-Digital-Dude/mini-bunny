import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { createAdminClient } from "@/lib/supabase"
import { logAudit } from "@/lib/auditLog"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error

  const { id } = await params
  const { locked } = await req.json()

  if (id === session!.user.id) return NextResponse.json({ error: "You cannot lock your own account" }, { status: 400 })

  // also block sign-in at Supabase, not only in our own checks
  const { error: banError } = await createAdminClient().auth.admin.updateUserById(id, { ban_duration: locked ? "876000h" : "none" })
  if (banError) return NextResponse.json({ error: "Could not update sign-in access" }, { status: 502 })

  const user = await prisma.user.update({
    where: { id },
    data: { isLocked: locked },
    select: { id: true, email: true, isLocked: true },
  })

  await logAudit({
    actorId: session!.user.id,
    actorEmail: session!.user.email,
    actorRole: session!.user.role,
    action: locked ? "customer.locked" : "customer.unlocked",
    entityType: "User",
    entityId: id,
  })

  return NextResponse.json({ user })
}
