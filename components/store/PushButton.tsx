"use client"

import { useEffect, useState } from "react"
import { Bell, Check } from "lucide-react"
import { toast } from "sonner"
import { pushSupported, turnOnPush } from "@/lib/pushClient"

export default function PushButton({ orderId, label, className }: { orderId?: string; label: string; className?: string }) {
  const [state, setState] = useState<"hidden" | "ready" | "busy" | "on">("hidden")
  useEffect(() => { if (pushSupported() && Notification.permission !== "denied") setState("ready") }, [])
  if (state === "hidden") return null

  async function enable() {
    setState("busy")
    try {
      const on = await turnOnPush(orderId)
      setState(on ? "on" : "hidden")
      if (on) toast.success("Notifications are on")
    } catch {
      setState("ready")
      toast.error("Could not turn on notifications")
    }
  }

  return (
    <button type="button" onClick={enable} disabled={state !== "ready"} className={className ?? "inline-flex min-h-11 items-center gap-2 rounded-full border border-bunny-border bg-white px-5 text-sm font-bold text-bunny-navy"}>
      {state === "on" ? <Check className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
      {state === "on" ? "Notifications on" : label}
    </button>
  )
}
