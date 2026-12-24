"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import HomeSections from "@/components/store/home/HomeSections"
import { categoryFinder } from "@/components/store/home/inCategory"
import type { HomeData } from "@/components/store/home/load"
import { parseLayout } from "@/lib/homeLayout"

const STYLE = `
[data-section]{cursor:pointer;outline:2px dashed transparent;outline-offset:-2px}
[data-section]:hover{outline-color:#1F74B2}
[data-section][data-selected]{outline:3px solid #C4336A}
[data-section][data-over]{box-shadow:inset 0 6px 0 #C4336A}
[data-edit]{cursor:text;border-radius:4px}
[data-edit]:hover{background:rgba(31,116,178,.14)}
[data-edit]:focus{outline:2px solid #C4336A;background:rgba(255,255,255,.18)}
`

/**
 * The draft homepage, redrawn as the builder sends changes, so there is no reload and no lost scroll.
 * Inside the builder you can also click a section, drag it, or type over its headings.
 */
export default function LivePreview({ data }: { data: Omit<HomeData, "inCategory"> }) {
  const [layout, setLayout] = useState(data.layout)
  const [selected, setSelected] = useState("")
  const [framed, setFramed] = useState(false)
  const inCategory = useMemo(() => categoryFinder(data.categories, data.products), [data])
  const latest = useRef(layout)
  latest.current = layout

  useEffect(() => {
    if (window.parent === window) return // the full-page preview behaves like the real page
    setFramed(true)
    const tell = (message: object) => window.parent.postMessage(message, window.location.origin)
    const el = (e: Event, selector: string) => (e.target instanceof Element ? e.target : (e.target as Node | null)?.parentElement)?.closest<HTMLElement>(selector)
    let dragged = ""

    const receive = (e: MessageEvent) => {
      // only the builder page that frames this one, on this site
      if (e.origin !== window.location.origin || e.source !== window.parent || e.data?.type !== "home-layout") return
      const next = parseLayout(JSON.stringify(e.data.layout))
      if (next) setLayout(next)
      setSelected(String(e.data.selected || ""))
    }
    const click = (e: MouseEvent) => {
      const section = el(e, "[data-section]")
      if (!section) return
      // nothing should navigate away while editing
      e.preventDefault()
      e.stopPropagation()
      tell({ type: "home-select", id: section.dataset.section })
    }
    const save = (e: FocusEvent) => {
      const field = el(e, "[data-edit]")
      const id = el(e, "[data-section]")?.dataset.section
      const key = field?.dataset.edit
      if (!field || !id || !key) return
      const value = field.innerText.replace(/\n+$/, "")
      if (value !== latest.current.find((s) => s.id === id)?.props[key]) tell({ type: "home-text", id, key, value })
    }
    const keys = (e: KeyboardEvent) => {
      const field = el(e, "[data-edit]")
      if (field && e.key === "Enter" && (!e.shiftKey || field.dataset.edit !== "text")) {
        e.preventDefault()
        field.blur()
      }
    }
    const dragStart = (e: DragEvent) => {
      if (document.activeElement?.hasAttribute("data-edit")) return // selecting words, not moving a section
      dragged = el(e, "[data-section]")?.dataset.section || ""
      e.dataTransfer?.setData("text/plain", dragged)
    }
    const clearOver = () => document.querySelectorAll("[data-over]").forEach((n) => n.removeAttribute("data-over"))
    const dragOver = (e: DragEvent) => {
      const section = el(e, "[data-section]")
      if (!dragged || !section) return
      e.preventDefault()
      clearOver()
      section.setAttribute("data-over", "")
    }
    const drop = (e: DragEvent) => {
      e.preventDefault()
      const target = el(e, "[data-section]")?.dataset.section
      clearOver()
      if (dragged && target && target !== dragged) tell({ type: "home-move", id: dragged, target })
      dragged = ""
    }
    const dragEnd = () => { dragged = ""; clearOver() }

    const events: [string, any][] = [["click", click], ["focusout", save], ["keydown", keys], ["dragstart", dragStart], ["dragover", dragOver], ["drop", drop], ["dragend", dragEnd]]
    events.forEach(([name, fn]) => document.addEventListener(name, fn, true))
    window.addEventListener("message", receive)
    tell({ type: "home-preview-ready" })
    return () => {
      events.forEach(([name, fn]) => document.removeEventListener(name, fn, true))
      window.removeEventListener("message", receive)
    }
  }, [])

  useEffect(() => {
    if (!framed) return
    document.querySelectorAll<HTMLElement>("[data-section]").forEach((n) => {
      n.draggable = true
      n.toggleAttribute("data-selected", n.dataset.section === selected)
    })
    document.querySelectorAll<HTMLElement>("[data-edit]").forEach((n) => n.setAttribute("contenteditable", "plaintext-only"))
  })

  return (
    <>
      {framed && <style>{STYLE}</style>}
      <HomeSections data={{ ...data, layout, inCategory }} />
    </>
  )
}
