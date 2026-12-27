"use client"

import { useEffect, useState } from "react"
import LandingPage, { type LandingData } from "@/components/store/LandingPage"

/** Takes the unsaved page from the editor and tells it which section was tapped. */
export default function LivePreview({ data }: { data: LandingData }) {
  const [page, setPage] = useState(data.page)
  const [selected, setSelected] = useState("")

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "lp-page") return
      setPage(e.data.page)
      setSelected((old) => {
        if (e.data.selected && e.data.selected !== old) document.getElementById(`s-${e.data.selected}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" })
        return e.data.selected || ""
      })
    }
    window.addEventListener("message", listen)
    window.parent.postMessage({ type: "lp-ready" }, window.location.origin)
    return () => window.removeEventListener("message", listen)
  }, [])

  return <LandingPage {...data} page={page} preview editing selected={selected} onSelect={(id) => { setSelected(id); window.parent.postMessage({ type: "lp-select", id }, window.location.origin) }} />
}
