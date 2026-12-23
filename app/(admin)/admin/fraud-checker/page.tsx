"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import FraudResult from "@/components/admin/FraudResult"

export default function FraudCheckerPage() {
  const [phone, setPhone] = useState("")
  const [asked, setAsked] = useState("")
  useEffect(() => {
    const given = new URLSearchParams(window.location.search).get("phone")
    if (given) {
      setPhone(given)
      setAsked(given)
    }
  }, [])
  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Fraud checker</h1>
        <p className="text-sm text-slate-500">A customer's delivery record from your own orders and from Steadfast.</p>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setAsked(phone.trim()) }}>
        <input className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm" inputMode="tel" autoComplete="off" placeholder="01XXXXXXXXX" aria-label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button className="h-10 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white">Check</button>
      </form>
      {asked && <FraudResult key={asked} phone={asked} />}
      <p className="text-xs text-slate-500">Open an order's quick look in <Link className="underline" href="/admin/orders">Orders</Link> to check it from there.</p>
    </div>
  )
}
