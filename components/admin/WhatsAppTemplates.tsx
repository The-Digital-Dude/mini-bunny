"use client"

import { useEffect, useState } from "react"
import { fillMessage, type WaTemplate } from "@/lib/messageDefaults"

/** One button per saved message; opens WhatsApp with the order's details filled in. */
export default function WhatsAppTemplates({ order }: { order: any }) {
  const [list, setList] = useState<WaTemplate[]>([])
  useEffect(() => {
    fetch("/api/admin/message-templates").then((r) => (r.ok ? r.json() : null)).then((d) => setList(d?.whatsapp || [])).catch(() => {})
  }, [])
  const phone = String(order.shippingPhone || "").replace(/\D/g, "").replace(/^88/, "")
  if (phone.length < 11 || !list.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="font-semibold text-muted-foreground">WhatsApp:</span>
      {list.map((t) => (
        <a key={t.id} target="_blank" rel="noreferrer" href={`https://wa.me/88${phone}?text=${encodeURIComponent(fillMessage(t.text, order))}`}
          className="rounded-full border border-success-line bg-success-soft inline-flex min-h-10 items-center px-3 font-semibold text-success hover:bg-success-soft">
          {t.name}
        </a>
      ))}
    </div>
  )
}
