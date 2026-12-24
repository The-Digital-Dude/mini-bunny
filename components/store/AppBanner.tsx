"use client"

import { useEffect, useState } from "react"
import { Download, X } from "lucide-react"
import PushButton from "@/components/store/PushButton"

const KEY = "mb-app-banner-closed"

/** Offers to put the shop on the home screen, and to send offers once it is there. */
export default function AppBanner() {
  const [prompt, setPrompt] = useState<any>(null)
  const [ios, setIos] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [closed, setClosed] = useState(true)

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {})
    try { setClosed(localStorage.getItem(KEY) === "1") } catch {}
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true
    setInstalled(standalone)
    setIos(!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent))
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e) }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  const askForOffers = installed && typeof Notification !== "undefined" && Notification.permission === "default"
  if (closed || !(prompt || ios || askForOffers)) return null

  function close() {
    setClosed(true)
    try { localStorage.setItem(KEY, "1") } catch {}
  }

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-bunny-border bg-white p-3 shadow-lg md:bottom-4">
      <div className="min-w-0 flex-1 text-sm text-bunny-navy">
        <p className="font-bold">{askForOffers ? "Hear about offers first" : "Put Mini Bunny on your phone"}</p>
        {ios && !prompt && <p className="text-xs text-bunny-text-muted">Tap Share, then Add to Home Screen.</p>}
      </div>
      {prompt && (
        <button type="button" onClick={async () => { prompt.prompt(); await prompt.userChoice; setPrompt(null); close() }} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-bunny-navy px-4 text-sm font-bold text-white">
          <Download className="h-4 w-4" />Install
        </button>
      )}
      {askForOffers && <PushButton label="Turn on" />}
      <button type="button" onClick={close} aria-label="Close" className="flex h-11 w-11 items-center justify-center text-bunny-text-muted"><X className="h-4 w-4" /></button>
    </div>
  )
}
