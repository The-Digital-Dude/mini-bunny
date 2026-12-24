"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { useState } from "react"
import { usePagination, Pager } from "@/components/admin/Pager"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { PlusCircle, Copy, Check, AlertCircle, CheckCircle2, XCircle, Clock, ShieldCheck, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { StatCard } from "@/components/admin/ui/StatCard"

type GiftCard = {
  id: string
  code: string
  theme: string
  amount: number
  balance: number
  senderName: string | null
  senderEmail: string | null
  recipientName: string
  recipientEmail: string
  message: string | null
  paymentMethod: string | null
  paymentTrxId: string | null
  paymentStatus: string // PAID | PENDING_VERIFICATION | REJECTED
  isActive: boolean
  expiresAt: string | null
  createdAt: string
  transactions?: Array<{ id: string; amount: number; type: string; createdAt: string; order?: { orderNumber: string } }>
}

const empty = () => ({
  recipientEmail: "",
  recipientName: "",
  senderName: "",
  amount: "",
  message: "",
  expiresAt: "",
  sendEmail: true,
})

export default function GiftCardsClient({ data }: { data: GiftCard[] }) {
  const [cards, setCards] = useState<GiftCard[]>(data)
  const [activeFilter, setActiveFilter] = useState<"pending" | "active" | "all">("pending")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(empty())
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const pendingCards = cards.filter((c) => c.paymentStatus === "PENDING_VERIFICATION")
  const activeCards = cards.filter((c) => c.isActive && c.paymentStatus === "PAID")

  const filteredCards =
    activeFilter === "pending"
      ? pendingCards
      : activeFilter === "active"
      ? activeCards
      : cards


  const pg = usePagination(filteredCards, 20)
  async function refreshList() {
    try {
      const res = await fetch("/api/admin/gift-cards")
      if (res.ok) setCards(await res.json())
    } catch {}
  }

  async function handleCreate() {
    if (!form.recipientEmail || !form.amount) {
      toast.error("Recipient email and amount required")
      return
    }
    setSaving(true)
    const res = await fetch("/api/admin/gift-cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, paymentStatus: "PAID", isActive: true }),
    })
    setSaving(false)
    if (!res.ok) {
      toast.error("Failed to create gift card")
      return
    }
    toast.success("Gift card created and email sent!")
    setOpen(false)
    setForm(empty())
    refreshList()
  }

  async function verifyPayment(id: string, approve: boolean) {
    const card = cards.find((c) => c.id === id)
    const ok = await confirmDialog(approve
      ? { title: `Approve this ৳${Number(card?.amount).toLocaleString()} gift card?`, description: `Check payment ${card?.paymentTrxId ?? "(no transaction ID)"} first. The card becomes usable and is emailed to ${card?.recipientEmail}.`, confirmLabel: "Approve" }
      : { title: "Reject this payment?", description: "The gift card will not be activated.", confirmLabel: "Reject", tone: "danger" })
    if (!ok) return
    setActionLoading(id)
    const res = await apiAction(`/api/admin/gift-cards/${id}`, {
      method: "PATCH", body: { paymentStatus: approve ? "PAID" : "REJECTED", isActive: approve, sendEmail: approve },
      success: approve ? "Payment approved and gift card activated" : "Payment rejected", error: "Could not update the payment",
    })
    if (res.ok) await refreshList()
    setActionLoading(null)
  }

  async function toggleActive(id: string, isActive: boolean) {
    const res = await apiAction(`/api/admin/gift-cards/${id}`, { method: "PATCH", body: { isActive }, success: isActive ? "Gift card turned on" : "Gift card turned off", error: "Could not update the gift card" })
    if (res.ok) setCards((cs) => cs.map((c) => (c.id === id ? { ...c, isActive } : c)))
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code)
    setCopied(code)
    setTimeout(() => setCopied(null), 2000)
  }

  const totalIssued = cards.filter((c) => c.paymentStatus === "PAID").reduce((s, c) => s + Number(c.amount), 0)
  const totalBalance = cards.filter((c) => c.paymentStatus === "PAID").reduce((s, c) => s + Number(c.balance), 0)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Payments to check" value={pendingCards.length} sub="bKash / Nagad" icon={Clock} color={pendingCards.length ? "warning" : "neutral"} />
        <StatCard title="Active cards" value={activeCards.length} sub="ready to use" icon={ShieldCheck} />
        <StatCard title="Total sold or given" value={`৳${totalIssued.toLocaleString()}`} sub="paid cards" icon={CheckCircle2} />
        <StatCard title="Still unspent" value={`৳${totalBalance.toLocaleString()}`} sub="store balance" icon={AlertCircle} />
      </div>

      {/* Toolbar & Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-muted/60 rounded-xl border w-full sm:w-auto">
          <button
            type="button"
            aria-pressed={activeFilter === "pending"}
            onClick={() => setActiveFilter("pending")}
            className={`min-h-10 px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeFilter === "pending"
                ? "bg-card text-primary shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Waiting to check</span>
            {pendingCards.length > 0 && (
              <span className="px-1.5 py-0.2 bg-warning text-white rounded-full text-xs font-bold">
                {pendingCards.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("active")}
            className={`min-h-10 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
              activeFilter === "active"
                ? "bg-card text-primary shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Active Cards ({activeCards.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("all")}
            className={`min-h-10 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
              activeFilter === "all"
                ? "bg-card text-primary shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All Cards ({cards.length})
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button variant="outline" size="sm" onClick={refreshList} className="rounded-xl">
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
          </Button>
          <Button onClick={() => setOpen(true)} className="rounded-xl bg-primary">
            <PlusCircle className="w-4 h-4 mr-1.5" /> Give a free card
          </Button>
        </div>
      </div>

      {/* Manual Issue Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Give a free gift card</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground">Recipient Email *</label>
              <Input
                value={form.recipientEmail}
                onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
                placeholder="parent@email.com"
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground">Recipient Name</label>
              <Input
                value={form.recipientName}
                onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                placeholder="e.g. Tanzina & Baby Rayan"
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground">From (Sender Name)</label>
              <Input
                value={form.senderName}
                onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                placeholder="Mini Bunny Boutique"
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground">Amount (৳) *</label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="1000"
                className="rounded-xl font-mono font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground">Personal Message</label>
              <Input
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Welcome to the Mini Bunny family!"
                className="rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-muted-foreground">Expiry Date (Optional)</label>
              <Input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Switch aria-label="Email the card to the recipient" checked={form.sendEmail} onCheckedChange={(v) => setForm({ ...form, sendEmail: v })} />
              <label className="text-xs font-medium">Send voucher email to recipient</label>
            </div>
            <Button
              className="w-full rounded-xl bg-primary mt-2"
              onClick={handleCreate}
              disabled={saving}
            >
              {saving ? "Creating..." : "Create gift card"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Table */}
      <div className="rounded-2xl border bg-card overflow-hidden shadow-xs">
        <Table className="admin-table-cards">
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Code</TableHead>
              <TableHead>Recipient</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Balance</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCards.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                  {activeFilter === "pending"
                    ? "No payments waiting to be checked."
                    : "No gift cards found in this view."}
                </TableCell>
              </TableRow>
            )}
            {pg.pageItems.map((c) => {
              const isPending = c.paymentStatus === "PENDING_VERIFICATION"
              const isRejected = c.paymentStatus === "REJECTED"

              return (
                <TableRow key={c.id} className={isPending ? "bg-warning-soft" : ""}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-xs font-bold text-primary bg-muted/60 px-2 py-1 rounded-lg">
                        {c.code}
                      </code>
                      <button
                        onClick={() => copyCode(c.code)}
                        className="inline-flex h-10 w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                        title="Copy code"
                          aria-label={`Copy code ${c.code}`}
                      >
                        {copied === c.code ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold block mt-0.5">
                      {c.theme || "classic-gold"}
                    </span>
                  </TableCell>

                  <TableCell data-label="Recipient">
                    <div className="text-xs font-bold text-primary">{c.recipientName}</div>
                    <div className="text-xs text-muted-foreground">{c.recipientEmail}</div>
                    {c.senderName && (
                      <div className="text-xs text-muted-foreground italic mt-0.5">
                        from {c.senderName}
                      </div>
                    )}
                  </TableCell>

                  <TableCell data-label="Amount" className="font-mono font-bold text-xs text-primary">
                    ৳{Number(c.amount).toLocaleString()}
                  </TableCell>

                  <TableCell data-label="Balance">
                    <span
                      className={`font-mono font-bold text-xs ${
                        Number(c.balance) > 0 ? "text-success" : "text-muted-foreground"
                      }`}
                    >
                      ৳{Number(c.balance).toLocaleString()}
                    </span>
                  </TableCell>

                  <TableCell data-label="Payment">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                          c.paymentMethod === "BKASH" ? "bg-[#E2136E]/10 text-[#E2136E]" :
                          c.paymentMethod === "NAGAD" ? "bg-[#F7941D]/10 text-[#F7941D]" :
                          "bg-secondary text-primary"
                        }`}>
                          {c.paymentMethod || "Mobile payment"}
                        </span>
                      </div>
                      {c.paymentTrxId ? (
                        <div className="font-mono text-xs font-bold text-foreground bg-card px-2 py-0.5 rounded border inline-block">
                          ID: {c.paymentTrxId}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">No transaction ID</span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell data-label="Status">
                    {isPending ? (
                      <StatusBadge status="PENDING_VERIFICATION" />
                    ) : isRejected ? (
                      <StatusBadge status="REJECTED" />
                    ) : c.isActive ? (
                      <StatusBadge status="ACTIVE" />
                    ) : (
                      <StatusBadge status="INACTIVE" label="Off or used up" />
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    {isPending ? (
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          onClick={() => verifyPayment(c.id, true)}
                          disabled={actionLoading === c.id}
                          className="bg-success hover:bg-success/90 text-white text-xs rounded-xl h-10 px-3"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label="Reject payment"
                          onClick={() => verifyPayment(c.id, false)}
                          disabled={actionLoading === c.id}
                          className="text-danger hover:bg-danger-soft border-danger-line text-xs rounded-xl h-10 px-2.5"
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-2">
                        <Switch
                          aria-label={`Gift card ${c.code} on`}
                          checked={c.isActive}
                          onCheckedChange={(v) => toggleActive(c.id, v)}
                          disabled={isRejected}
                        />
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <Pager {...pg} onPage={pg.setPage} />
      </div>
    </div>
  )
}
