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
      <span className="font-semibold text-slate-600">WhatsApp:</span>
      {list.map((t) => (
        <a key={t.id} target="_blank" rel="noreferrer" href={`https://wa.me/88${phone}?text=${encodeURIComponent(fillMessage(t.text, order))}`}
          className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100">
          {t.name}
        </a>
      ))}
    </div>
  )
}
