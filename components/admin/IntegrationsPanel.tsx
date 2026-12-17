"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { INTEGRATION_FIELDS, INTEGRATION_GROUPS, SECRET_MASK } from "@/lib/integrationFields"

type Loaded = { key: string; value: string; source: "settings" | "env" | "none" }

const SOURCE_TEXT = { settings: "Saved here", env: "From server environment", none: "Not set" } as const

export default function IntegrationsPanel() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [values, setValues] = useState<Record<string, string>>({})
  const [sources, setSources] = useState<Record<string, Loaded["source"]>>({})
  const [testPhone, setTestPhone] = useState("")
  const [testing, setTesting] = useState(false)

  async function load() {
    const res = await fetch("/api/admin/integrations", { cache: "no-store" })
    const d = await res.json()
    const v: Record<string, string> = {}
    const s: Record<string, Loaded["source"]> = {}
    for (const f of d.fields as Loaded[]) {
      v[f.key] = f.value
      s[f.key] = f.source
    }
    setValues(v)
    setSources(s)
    setLoading(false)
  }

  useEffect(() => {
    load().catch(() => {
      toast.error("Could not load integrations")
      setLoading(false)
    })
  }, [])

  async function save() {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || "Failed to save")
      toast.success("Integrations saved")
      await load()
    } catch (e: any) {
      toast.error(e.message || "Failed to save")
    } finally {
      setSaving(false)
    }
  }

  async function sendTest() {
    setTesting(true)
    try {
      const res = await fetch("/api/admin/integrations/test-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || "Test failed")
      toast.success("Test SMS sent")
    } catch (e: any) {
      toast.error(e.message || "Test failed")
    } finally {
      setTesting(false)
    }
  }

  if (loading) return <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>

  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        Keys saved here are used first. If a field is empty, the matching server environment variable is used instead.
        Saved secrets are never shown again — leave a masked field as it is to keep it, or clear it to remove it.
      </p>

      {INTEGRATION_GROUPS.map((g) => (
        <section key={g.id} className="rounded-xl border bg-white p-5 space-y-4">
          <div>
            <h3 className="font-semibold">{g.title}</h3>
            <p className="text-xs text-muted-foreground">{g.description}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {INTEGRATION_FIELDS.filter((f) => f.group === g.id).map((f) => (
              <div key={f.key} className="space-y-1">
                <label className="text-sm font-medium" htmlFor={f.key}>{f.label}</label>
                <Input
                  id={f.key}
                  type={f.secret ? "password" : "text"}
                  autoComplete="off"
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onFocus={(e) => { if (f.secret && values[f.key] === SECRET_MASK) e.currentTarget.select() }}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground">
                  {SOURCE_TEXT[sources[f.key] || "none"]}{f.hint ? ` · ${f.hint}` : ""}
                </p>
              </div>
            ))}
          </div>
          {g.id === "sms" && (
            <div className="flex flex-wrap items-end gap-2 border-t pt-4">
              <div className="space-y-1">
                <label className="text-sm font-medium" htmlFor="test-phone">Send a test SMS to</label>
                <Input id="test-phone" placeholder="01XXXXXXXXX" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className="w-48" />
              </div>
              <Button type="button" variant="outline" onClick={sendTest} disabled={testing || !testPhone}>
                {testing ? "Sending…" : "Send test"}
              </Button>
              <p className="text-[11px] text-muted-foreground w-full">Save your changes first, then send the test.</p>
            </div>
          )}
        </section>
      ))}

      <Button type="button" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save integrations"}</Button>
    </div>
  )
}
