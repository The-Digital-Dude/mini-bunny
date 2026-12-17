"use client"

import Link from "next/link"

export default function PrintButton({ orderId, waLink }: { orderId: string; waLink: string }) {
  return (
    <div className="mt-4 flex gap-2 print:hidden">
      <button onClick={() => window.print()} className="flex-1 rounded-lg bg-[#0D4478] px-3 py-2 text-sm font-semibold text-white">
        Print receipt
      </button>
      <a href={waLink} target="_blank" rel="noreferrer" className="flex-1 rounded-lg bg-green-600 px-3 py-2 text-center text-sm font-semibold text-white">
        WhatsApp
      </a>
      <Link href="/admin/pos" className="flex-1 rounded-lg border px-3 py-2 text-center text-sm font-semibold">
        New sale
      </Link>
      <Link href={`/admin/orders/${orderId}`} className="rounded-lg border px-3 py-2 text-sm">Order</Link>
    </div>
  )
}
