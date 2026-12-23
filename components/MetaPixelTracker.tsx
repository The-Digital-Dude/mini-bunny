"use client"

import { useEffect, useRef } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { captureFbc } from "@/lib/fbclid"

export default function MetaPixelTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const firstPage = useRef<string | null>(null)

  useEffect(() => {
    captureFbc()
    const url = `${pathname}?${searchParams}`
    if (firstPage.current === null || firstPage.current === url) {
      firstPage.current = url
      return
    }
    firstPage.current = ""
    const w = window as any
    if (typeof w.fbq === "function") {
      w.fbq("track", "PageView")
    }
  }, [pathname, searchParams])

  return null
}
