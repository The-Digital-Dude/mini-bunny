import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { runWorkflows } from "@/lib/workflowEngine"
import { createAdminClient } from "@/lib/supabase"
import { brevoSubscribe } from "@/lib/brevo"
import { sendWelcomeEmail } from "@/lib/email"

// Called right after a successful supabase.auth.signUp() on the client.
// Creates the matching Prisma profile row and mirrors the role into
// Supabase app_metadata so middleware can read it at the edge.
// The visitor may have no session yet (email confirmation), so the id is
// verified against Supabase and an existing profile is never overwritten.
export async function POST(req: Request) {
  try {
    const { id, name, phone, babyProfile } = await req.json()
    if (!id || !name?.trim()) {
      return NextResponse.json({ error: "id and name are required" }, { status: 400 })
    }

    const admin = createAdminClient()
    const { data, error } = await admin.auth.admin.getUserById(String(id))
    const account = data?.user
    const session = await auth()
    const isSelf = session?.user.id === id
    const justCreated = !!account && Date.now() - new Date(account.created_at).getTime() < 15 * 60 * 1000
    if (error || !account?.email || (!isSelf && !justCreated)) {
      return NextResponse.json({ error: "Could not verify this account" }, { status: 403 })
    }
    const email = account.email

    if (await prisma.user.findUnique({ where: { id } })) {
      return NextResponse.json({ error: "This account is already set up" }, { status: 409 })
    }
    if (await prisma.user.findUnique({ where: { email } })) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 })
    }

    const user = await prisma.user.create({
      data: { id, name: name.trim(), email, phone: phone || null, role: "CUSTOMER" },
    })

    await admin.auth.admin.updateUserById(id, {
      app_metadata: { role: user.role },
      user_metadata: { name: user.name },
    })

    let pointsAwarded = false
    const birthday = new Date(babyProfile?.birthday)
    if (babyProfile?.name?.trim() && !isNaN(birthday.getTime())) {
      await prisma.babyProfile.create({
        data: {
          userId: id,
          babyName: babyProfile.name.trim(),
          birthday,
          gender: babyProfile.gender || "Surprise",
          fitPreference: babyProfile.fitPreference || "standard",
        },
      })
      await prisma.loyaltyPoint.create({
        data: { userId: id, points: 100, type: "BABY_PROFILE", description: "Welcome bonus for adding a baby profile" },
      })
      pointsAwarded = true
    }

    // Fire-and-forget: welcome email + marketing list subscriptions
    sendWelcomeEmail({ to: email, name: user.name! }).catch(() => {})
    brevoSubscribe(email, user.name!).catch(() => {})

    runWorkflows("CUSTOMER_REGISTERED", { userId: user.id, customerName: user.name, customerEmail: user.email }).catch(() => {})
    return NextResponse.json({ id: user.id, name: user.name, email: user.email, pointsAwarded }, { status: 201 })
  } catch (error) {
    console.error("register failed", error)
    return NextResponse.json({ error: "Could not set up the account" }, { status: 500 })
  }
}
