"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import PushButton from "@/components/store/PushButton"

const KEY = "mb-app-banner-closed"

/** No install popup: only asks someone who already installed the shop whether they want offers. */
export default function AppBanner() {
  const [installed, setInstalled] = useState(false)
  const [closed, setClosed] = useState(true)

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {})
    try { setClosed(localStorage.getItem(KEY) === "1") } catch {}
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true)
    // Stops the browser showing its own install bar.
    const onPrompt = (e: Event) => e.preventDefault()
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  const askForOffers = installed && typeof Notification !== "undefined" && Notification.permission === "default"
  if (closed || !askForOffers) return null

  function close() {
    setClosed(true)
    try { localStorage.setItem(KEY, "1") } catch {}
  }

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-bunny-border bg-white p-3 shadow-lg md:bottom-4">
      <p className="min-w-0 flex-1 text-sm font-bold text-bunny-navy">Hear about offers first</p>
      <PushButton label="Turn on" />
      <button type="button" onClick={close} aria-label="Close" className="flex h-11 w-11 items-center justify-center text-bunny-text-muted"><X className="h-4 w-4" /></button>
    </div>
  )
}
