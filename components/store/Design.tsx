"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { DEFAULT_DESIGN, designCss, parseDesign, type Design } from "@/lib/design"

const DesignContext = createContext<Design>(DEFAULT_DESIGN)
export const useDesign = () => useContext(DesignContext)

/** Applies the saved look to the shop, and follows the admin's live preview. */
export function DesignProvider({ value, fonts, children }: { value: Design; fonts: Record<string, string>; children: React.ReactNode }) {
  const [design, setDesign] = useState(value)
  useEffect(() => setDesign(value), [value])
  useEffect(() => {
    if (window.parent === window) return
    const listen = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === window.parent && e.data?.type === "design") setDesign(parseDesign(e.data.design))
    }
    window.addEventListener("message", listen)
    window.parent.postMessage({ type: "design-ready" }, window.location.origin)
    return () => window.removeEventListener("message", listen)
  }, [])
  return (
    <DesignContext.Provider value={design}>
      <style dangerouslySetInnerHTML={{ __html: designCss(design, fonts) }} />
      {children}
    </DesignContext.Provider>
  )
}
