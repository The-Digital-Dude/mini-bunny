"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SaveBar } from "@/components/admin/ui/Sections"
import { INTEGRATION_FIELDS, INTEGRATION_GROUPS, SECRET_MASK, type IntegrationGroup } from "@/lib/integrationFields"

type Loaded = { key: string; value: string; source: "settings" | "env" | "none" }

const SOURCE_TEXT = { settings: "Saved here", env: "From server environment", none: "Not set" } as const

const byKey = <K extends "value" | "source">(list: Loaded[], field: K) =>
  Object.fromEntries(list.map((f) => [f.key, f[field]])) as Record<string, Loaded[K]>

export default function IntegrationsPanel({ groups, initial }: { groups: IntegrationGroup[]; initial: Loaded[] }) {
  // each settings tab shows, and saves, only its own services
  const shown = INTEGRATION_FIELDS.filter((f) => groups.includes(f.group))
  const [saving, setSaving] = useState(false)
  const [values, setValues] = useState<Record<string, string>>(() => byKey(initial, "value"))
  const [sources, setSources] = useState<Record<string, Loaded["source"]>>(() => byKey(initial, "source"))
  const [testPhone, setTestPhone] = useState("")
  const [testing, setTesting] = useState(false)

  async function load() {
    const res = await fetch("/api/admin/integrations", { cache: "no-store" })
    const d = await res.json()
    setValues(byKey(d.fields, "value"))
    setSources(byKey(d.fields, "source"))
  }

  async function save() {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: Object.fromEntries(shown.map((f) => [f.key, values[f.key] ?? ""])) }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.error || "Failed to save")
      toast.success("Saved")
      await load()
    } catch (e: any) {
      toast.error(e.message || "Failed to save")
    } finally {
      setSaving(false)
    }
  }

  // Steadfast posts here. The www address is used because a redirect would lose the request.
  const [stores, setStores] = useState<{ id: string; name: string }[]>([])
  async function loadStores() {
    const res = await fetch("/api/courier/carrybee?stores=1", { cache: "no-store" })
    const d = await res.json()
    if (!res.ok) return toast.error(d.error || "Could not load stores")
    setStores(d.stores)
    if (!d.stores.length) toast.error("No pickup stores in this Carrybee account")
  }

  const webhookUrl = (courier = "steadfast") => {
    const origin = window.location.origin.includes("localhost") ? "https://www.minibunnybd.com" : window.location.origin
    return `${origin}/api/webhooks/${courier}`
  }
  const copy = (text: string, what: string) =>
    navigator.clipboard.writeText(text).then(() => toast.success(`${what} copied`), () => toast.error("Could not copy"))

  function newToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(24))
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
    setValues((v) => ({ ...v, steadfast_webhook_token: token }))
    copy(token, "Token")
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

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Saved secrets are never shown again: leave a masked field as it is to keep it, or clear it to remove it.
      </p>

      {INTEGRATION_GROUPS.filter((g) => groups.includes(g.id)).map((g) => (
        <section key={g.id} className="rounded-xl border bg-card p-5 space-y-4">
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
                  name={`integration-${f.key}`}
                  autoComplete={f.secret ? "new-password" : "off"}
                  data-lpignore="true"
                  data-1p-ignore
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onFocus={(e) => { if (f.secret && values[f.key] === SECRET_MASK) e.currentTarget.select() }}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  {SOURCE_TEXT[sources[f.key] || "none"]}{f.hint ? ` · ${f.hint}` : ""}
                </p>
              </div>
            ))}
          </div>
          {g.id === "steadfast" && (
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Courier status updates (webhook)</p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded-md bg-muted px-3 py-2 text-xs">{webhookUrl()}</code>
                <Button type="button" variant="outline" onClick={() => copy(webhookUrl(), "Callback URL")}>Copy URL</Button>
                <Button type="button" variant="outline" onClick={newToken}>New token</Button>
              </div>
              <ol className="list-decimal pl-4 text-xs text-muted-foreground space-y-0.5">
                <li>Press New token. It fills the Webhook auth token box and copies it.</li>
                <li>In Steadfast → Webhook, paste it as Auth Token, and paste the URL above as Callback URL. Do not use Steadfast&apos;s Generate button.</li>
                <li>Press Save keys here, then save in Steadfast.</li>
              </ol>
            </div>
          )}
          {g.id === "fraud" && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={async () => {
                const d = await fetch("/api/admin/fraud-check?quota=1", { cache: "no-store" }).then((r) => r.json())
                if (d.error) toast.error(d.error)
                else toast.success(`Key works. ${d.remaining} of ${d.total} lookups left.`)
              }}>Test key</Button>
              <p className="text-xs text-muted-foreground">Save first. The test uses no lookups.</p>
            </div>
          )}
          {g.id === "carrybee" && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" onClick={loadStores}>Load stores</Button>
                {stores.map((st) => (
                  <Button key={st.id} type="button" variant="outline" onClick={() => setValues((v) => ({ ...v, carrybee_store_id: st.id }))}>
                    Use {st.name}
                  </Button>
                ))}
              </div>
              <p className="text-sm font-medium">Courier status updates (webhook)</p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded-md bg-muted px-3 py-2 text-xs">{webhookUrl("carrybee")}</code>
                <Button type="button" variant="outline" onClick={() => copy(webhookUrl("carrybee"), "Webhook URL")}>Copy URL</Button>
              </div>
              <p className="text-xs text-muted-foreground">Save the secret here first, then add this URL on Carrybee → Webhook Integration.</p>
            </div>
          )}
          {g.id === "sms" && (
            <div className="flex flex-wrap items-end gap-2 border-t pt-4">
              <div className="space-y-1">
                <label className="text-sm font-medium" htmlFor="test-phone">Send a test SMS to</label>
                <Input id="test-phone" placeholder="01XXXXXXXXX" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} className="w-48" />
              </div>
              <Button type="button" variant="outline" onClick={sendTest} disabled={testing || !testPhone}>
                {testing ? "Sending…" : "Send test"}
              </Button>
              <p className="text-xs text-muted-foreground w-full">Save your changes first, then send the test.</p>
            </div>
          )}
        </section>
      ))}

      <SaveBar onSave={save} saving={saving} label="Save keys" />
    </div>
  )
}
