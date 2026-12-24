import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import BookingsClient from "./BookingsClient"

export default async function BookingsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const [bookings, services] = await Promise.all([
    prisma.booking.findMany({
      include: { service: { select: { name: true, price: true, durationMins: true } } },
      orderBy: { bookingDate: "asc" },
    }),
    prisma.bookingService.findMany({ orderBy: { createdAt: "desc" } }),
  ])

  return (
    <div>
      <PageHeader title="Bookings" description="Booking services and customer appointments." />
      <BookingsClient bookings={JSON.parse(JSON.stringify(bookings))} services={JSON.parse(JSON.stringify(services))} />
    </div>
  )
}
