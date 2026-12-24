import { statusLabel } from "@/components/admin/ui/StatusBadge"
import { pageSize } from "@/lib/pageSize"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import AdminPagination from "@/components/admin/AdminPagination"

export const dynamic = "force-dynamic"

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<{ entity?: string; actor?: string; page?: string }> }) {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const { entity, actor, page: pageParam } = await searchParams
  const PAGE_SIZE = pageSize(((await searchParams) as { size?: string }).size)
  const page = Math.max(1, parseInt(pageParam || "1") || 1)
  const where = {
    ...(entity ? { entityType: entity } : {}),
    ...(actor ? { actorEmail: { contains: actor, mode: "insensitive" as const } } : {}),
  }
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.auditLog.count({ where }),
  ])
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const ACTION_COLORS: Record<string, string> = {
    "order.created": "bg-success-soft text-success",
    "order.status_changed": "bg-secondary text-primary",
    "return.status_changed": "bg-warning-soft text-warning",
    "product.updated": "bg-secondary text-primary",
    "settings.updated": "bg-muted text-foreground",
  }

  return (
    <div>
      <PageHeader title="Activity log" description={`Who changed what, newest first. ${total} entries.`} />

      <div className="rounded-2xl border border-border bg-card overflow-x-auto">
        <table className="admin-table-cards w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-3 font-semibold text-muted-foreground">When</th>
              <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Who</th>
              <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Action</th>
              <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Item</th>
              <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Reference</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {logs.length === 0 && (
              <tr><td colSpan={5} className="text-center text-muted-foreground py-8">No activity yet</td></tr>
            )}
            {logs.map(log => (
              <tr key={log.id} className="hover:bg-muted/10">
                <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td data-label="Who" className="px-4 py-3">
                  <span className="font-medium">{log.actorEmail || "System"}</span>
                  {log.actorRole && <span className="ml-1.5 text-xs text-muted-foreground">({log.actorRole})</span>}
                </td>
                <td data-label="Action" className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${ACTION_COLORS[log.action] || "bg-muted text-foreground"}`}>
                    {statusLabel(log.action.replace(/\./g, "_"))}
                  </span>
                </td>
                <td data-label="Item" className="px-4 py-3 text-muted-foreground">{log.entityType}</td>
                <td data-label="Reference" className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.entityId?.slice(0, 8)}…</td>
              </tr>
            ))}
          </tbody>
        </table>
        <AdminPagination page={page} totalPages={totalPages} basePath="/admin/audit-log" />
      </div>
    </div>
  )
}
