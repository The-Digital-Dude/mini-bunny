"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { apiAction } from "@/components/admin/ui/apiAction"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { buttonClass } from "@/components/admin/ui/Button"
import { ALERT_TYPES, type AlertSettings } from "@/lib/alertSettings"
import { useAdminStore } from "@/store/useAdminStore"

const box = "rounded-2xl border border-border bg-card p-4 text-sm"
const input = "h-10 rounded-xl border border-input bg-card px-2.5 text-sm"
const button = buttonClass("secondary", "sm")

export default function NotificationsPage() {
  const fetchBadges = useAdminStore((s) => s.fetchBadges)
  const [rows, setRows] = useState<any[] | null>(null)
  const [settings, setSettings] = useState<AlertSettings | null>(null)
  const [type, setType] = useState("")
  const [unread, setUnread] = useState(false)
  const pg = usePagination<any>(rows ?? [], 20)

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/notifications?history=1&type=${type}${unread ? "&unread=1" : ""}`)
    if (!res.ok) return toast.error("Could not load alerts")
    const data = await res.json()
    setRows(data.rows)
    setSettings((s) => s ?? data.settings)
  }, [type, unread])
  useEffect(() => { load() }, [load])

  const mark = async (body: object) => {
    const res = await apiAction("/api/admin/notifications", { method: "PATCH", body, error: "Could not mark as read" })
    if (!res.ok) return
    load()
    fetchBadges()
  }
  const save = async () => {
    const res = await apiAction("/api/admin/notifications", { method: "PUT", body: settings, success: "Alert settings saved", error: "Could not save" })
    if (!res.ok) return
    fetchBadges()
  }
  const set = (patch: Partial<AlertSettings>) => setSettings({ ...settings!, ...patch })

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Alerts" description="New orders, low stock and things that are stuck." />

      {settings && (
        <details className={box}>
          <summary className="cursor-pointer font-semibold">Alert settings</summary>
          <div className="mt-3 space-y-2">
            {ALERT_TYPES.map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input type="checkbox" checked={!settings.off.includes(key)} onChange={(e) => set({ off: e.target.checked ? settings.off.filter((k) => k !== key) : [...settings.off, key] })} />
                {label}
              </label>
            ))}
            <hr />
            <label className="flex items-center gap-2"><input type="checkbox" checked={settings.sound} onChange={(e) => set({ sound: e.target.checked })} />Play a sound for new alerts</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={settings.email} onChange={(e) => set({ email: e.target.checked })} />Email new orders and urgent alerts to the support email</label>
            {([["lowStock", "Low stock when this many or fewer are left"], ["bookDays", "Stuck: not booked after (days)"], ["shipDays", "Stuck: no delivery result after (days)"]] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <span className="flex-1">{label}</span>
                <input type="number" min={1} className={`${input} w-20`} value={settings[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} />
              </label>
            ))}
            <div className="flex flex-wrap gap-2 pt-1">
              <button className={buttonClass("primary", "sm")} onClick={save}>Save settings</button>
              <button className={button} onClick={async () => {
                if (!("Notification" in window)) return toast.error("This browser does not support pop-ups")
                const answer = await Notification.requestPermission()
                answer === "granted" ? toast.success("Browser pop-ups are on") : toast.error("Pop-ups are blocked in this browser")
              }}>Turn on browser pop-ups</button>
            </div>
          </div>
        </details>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select className={input} value={type} onChange={(e) => setType(e.target.value)} aria-label="Alert type">
          <option value="">All types</option>
          {ALERT_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={unread} onChange={(e) => setUnread(e.target.checked)} />Unread only</label>
        <button className={`${button} ml-auto`} onClick={() => mark({ all: true })}>Mark all read</button>
      </div>

      <div className="rounded-2xl border border-border bg-card divide-y divide-border text-sm">
        {rows === null && <p className="p-4 text-muted-foreground">Loading…</p>}
        {rows?.length === 0 && <p className="p-4 text-muted-foreground">No alerts.</p>}
        {pg.pageItems.map((n) => (
          <div key={n.id} className="flex items-center gap-3 p-3">
            <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-transparent" : n.severity === "danger" ? "bg-danger" : "bg-primary"}`} />
            <Link href={n.href} onClick={() => !n.readAt && mark({ id: n.id })} className="flex-1 min-w-0">
              <p className={n.readAt ? "text-muted-foreground" : "font-semibold"}>{n.title}</p>
              <p className="text-xs text-muted-foreground">{n.message} · {new Date(n.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</p>
            </Link>
            {!n.readAt && <button className={button} onClick={() => mark({ id: n.id })}>Mark read</button>}
          </div>
        ))}
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
