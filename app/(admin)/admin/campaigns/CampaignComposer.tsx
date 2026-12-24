"use client"

import { usePagination, Pager } from "@/components/admin/Pager"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Send, Trash2, Edit, Plus, X } from "lucide-react"
import { toast } from "sonner"

interface Campaign {
  id: string
  name: string
  subject: string
  status: string
  recipientCount: number
  sentAt?: string
  scheduledAt?: string
  createdAt: string
}

interface Props {
  campaigns: Campaign[]
  subscriberCount: number
}

export default function CampaignComposer({ campaigns: initial, subscriberCount }: Props) {
  const [campaigns, setCampaigns] = useState(initial)
  const [composing, setComposing] = useState(false)
  const [form, setForm] = useState({ name: "", subject: "", body: "" })
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState<string | null>(null)

  async function saveDraft() {
    if (!form.name || !form.subject || !form.body) return toast.error("All fields required")
    setSaving(true)
    const res = await apiAction("/api/admin/campaigns", { body: form, error: "Could not save the draft" })
    setSaving(false)
    if (!res.ok || !res.data?.campaign) return
    setCampaigns((prev) => [res.data.campaign, ...prev])
    setComposing(false)
    setForm({ name: "", subject: "", body: "" })
    toast.success("Draft saved")
  }

  async function sendCampaign(id: string) {
    if (!(await confirmDialog({ title: `Send this campaign to ${subscriberCount} subscribers?`, description: "Emails cannot be taken back once sent.", confirmLabel: "Send" }))) return
    setSending(id)
    const res = await apiAction(`/api/admin/campaigns/${id}`, { method: "PATCH", body: { action: "send" }, error: "Could not send the campaign" })
    setSending(null)
    if (!res.ok || !res.data?.campaign) return
    setCampaigns((prev) => prev.map((c) => c.id === id ? res.data.campaign : c))
    toast.success("Campaign sent")
  }

  async function deleteCampaign(id: string) {
    if (!(await confirmDialog({ title: "Delete this campaign?", description: "This cannot be undone.", confirmLabel: "Delete", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/campaigns/${id}`, { method: "DELETE", success: "Campaign deleted", error: "Could not delete" })
    if (!res.ok) return
    setCampaigns((prev) => prev.filter((c) => c.id !== id))
  }

  const pg = usePagination(campaigns, 20)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{subscriberCount} active subscribers</p>
        <Button onClick={() => setComposing(true)} disabled={composing}>
          <Plus className="h-4 w-4 mr-2" /> New Campaign
        </Button>
      </div>

      {composing && (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-bunny-soft">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">New Campaign</h3>
            <Button aria-label="Close" variant="ghost" size="sm" onClick={() => setComposing(false)}><X className="h-4 w-4" /></Button>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cn">Campaign Name</Label>
            <Input id="cn" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Black Friday Sale" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs">Subject Line</Label>
            <Input id="cs" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="50% off everything — today only!" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cb">Body (HTML)</Label>
            <Textarea id="cb" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} rows={8} placeholder="<h1>Hello!</h1><p>Your offer here...</p>" className="font-mono text-sm" />
          </div>
          <div className="flex gap-2">
            <Button onClick={saveDraft} disabled={saving}>
              {saving ? "Saving..." : "Save Draft"}
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {campaigns.length === 0 && (
          <p className="text-center text-muted-foreground py-12 text-sm">No campaigns yet</p>
        )}
        {pg.pageItems.map((c) => (
          <div key={c.id} className="rounded-2xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{c.name}</span>
                <StatusBadge status={c.status} />
              </div>
              <p className="text-sm text-muted-foreground">{c.subject}</p>
              <p className="text-xs text-muted-foreground">
                {c.status === "SENT"
                  ? `Sent ${new Date(c.sentAt!).toLocaleDateString()} · ${c.recipientCount} recipients`
                  : `Created ${new Date(c.createdAt).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              {c.status === "DRAFT" && (
                <Button size="sm" disabled={sending === c.id} onClick={() => sendCampaign(c.id)}>
                  <Send className="h-4 w-4 mr-1" /> {sending === c.id ? "Sending..." : "Send"}
                </Button>
              )}
              <Button aria-label={`Delete ${c.name}`} size="sm" variant="outline" onClick={() => deleteCampaign(c.id)}>
                <Trash2 className="h-4 w-4 text-danger" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Pager {...pg} onPage={pg.setPage} />
    </div>
  )
}
