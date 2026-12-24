"use client"

import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Button } from "@/components/admin/ui/Button"
import { controlClass } from "@/components/admin/ui/Field"
import { useEffect, useState } from "react"
import Link from "next/link"
import FraudResult from "@/components/admin/FraudResult"

export default function FraudCheckerPage() {
  const [phone, setPhone] = useState("")
  const [asked, setAsked] = useState("")
  const [quota, setQuota] = useState("")
  useEffect(() => {
    fetch("/api/admin/fraud-check?quota=1")
      .then((r) => r.json())
      .then((d) => setQuota(d.error || `${d.remaining} of ${d.total} lookups left this month`))
      .catch(() => {})
  }, [asked])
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
        <PageHeader title="Fraud check" description="A customer's delivery record from your orders, Steadfast and the multi-courier fraud service." className="mb-2" />
        {quota && <p className="text-xs text-muted-foreground">{quota}</p>}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setAsked(phone.trim()) }}>
        <input className={`${controlClass} flex-1`} inputMode="tel" autoComplete="off" placeholder="01XXXXXXXXX" aria-label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Button type="submit">Check</Button>
      </form>
      {asked && <FraudResult key={asked} phone={asked} />}
      <p className="text-xs text-muted-foreground">Open an order's quick look in <Link className="underline" href="/admin/orders">Orders</Link> to check it from there.</p>
    </div>
  )
}
