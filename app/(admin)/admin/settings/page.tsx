import prisma from "@/lib/prisma"
import { INTEGRATION_KEYS } from "@/lib/integrationFields"
import { listIntegrationFields } from "@/lib/integrations"
import { SettingsClient } from "./SettingsClient"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const settings = await prisma.setting.findMany({ where: { key: { notIn: INTEGRATION_KEYS } } })
  const settingsMap = settings.reduce((acc, setting) => {
    acc[setting.key] = setting.value
    return acc
  }, {} as Record<string, string>)

  const staff = await prisma.user.findMany({
    where: {
      role: { in: ["ADMIN", "STAFF"] },
    },
    orderBy: { createdAt: "desc" },
  })

  const integrations = await listIntegrationFields()

  const formattedStaff = staff.map((s) => ({
    id: s.id,
    name: s.name || "Unnamed Staff",
    email: s.email,
    role: s.role,
  }))

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Store settings"
        description="Shop details, payments, delivery, messages and staff."
      />

      <SettingsClient
        initialSettings={settingsMap}
        initialStaff={formattedStaff}
        integrations={integrations}
      />
    </div>
  )
}
