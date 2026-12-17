"use client"

import { useEffect } from "react"
import { classifyTraffic } from "@/lib/trafficSource"

const SESSION_KEY = "mb_traffic_sid"
const ATTR_COOKIE = "mb_attr"

/**
 * Records one "session_start" event per browser tab session with where the visitor came from
 * (referrer + UTM tags + click ids), and remembers the latest non-direct source in a cookie so the
 * checkout can credit the order to it. Sends no personal data.
 */
export default function TrafficTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return
      const sid = `s_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
      sessionStorage.setItem(SESSION_KEY, sid)

      const info = classifyTraffic({
        referrer: document.referrer,
        params: new URLSearchParams(window.location.search),
        ownHost: window.location.hostname,
      })

      if (info.source !== "DIRECT") {
        const value = encodeURIComponent(JSON.stringify({ s: info.source, c: info.campaign }))
        document.cookie = `${ATTR_COOKIE}=${value}; max-age=${30 * 86400}; path=/; SameSite=Lax`
      }

      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "session_start",
          sessionId: sid,
          metadata: { ...info, landing: window.location.pathname },
        }),
        keepalive: true,
      }).catch(() => {})
    } catch {
      // storage or network blocked — tracking is best-effort
    }
  }, [])

  return null
}
