"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Sections, SaveBar } from "@/components/admin/ui/Sections"
import { Fields } from "@/components/admin/ContentFields"
import { SECTIONS } from "@/lib/siteContent"

type Product = { id: string; name: string }
type Category = { slug: string; name: string }

export default function ContentClient({ initial, products, categories }: { initial: Record<string, any>; products: Product[]; categories: Category[] }) {
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)

  async function save(key: string) {
    setBusy(true)
    const res = await fetch(`/api/admin/content/${key}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values[key]) })
    setBusy(false)
    if (res.ok) toast.success("Saved. The shop now shows the new text.")
    else toast.error("Could not save")
  }

  return (
    <Sections
      sections={Object.entries(SECTIONS).map(([k, s]) => ({
        id: k,
        label: s.label,
        content: (
          <>
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-bunny-soft">
              <p className="text-sm text-muted-foreground">{s.help}</p>
              {k === "home" && (
                <p className="rounded-xl border border-info-line bg-info-soft p-3 text-sm text-info">
                  Once you publish from the <Link href="/admin/home-builder" className="font-semibold underline">Homepage builder</Link>, the homepage is edited there instead of here.
                </p>
              )}
              <Fields fields={s.fields} value={values[k]} products={products} categories={categories} onChange={(v) => setValues((all) => ({ ...all, [k]: v }))} />
            </div>
            <SaveBar onSave={() => save(k)} saving={busy} />
          </>
        ),
      }))}
    />
  )
}
