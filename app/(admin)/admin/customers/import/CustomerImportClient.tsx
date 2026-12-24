"use client"
import { apiAction } from "@/components/admin/ui/apiAction"
import { PageHeader } from "@/components/admin/ui/AdminPageHeader"
import { useState, useRef } from "react"

export default function CustomerImportClient() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async () => {
    if (!file) return
    setLoading(true)
    const fd = new FormData()
    fd.append("file", file)
    const res = await apiAction("/api/admin/customers/import", { body: fd, error: "Import failed" })
    setLoading(false)
    if (!res.ok) return
    setResult(res.data)
    setFile(null)
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <div className="max-w-xl">
      <PageHeader title="Import customers" description="Add many customers at once from a CSV file." backHref="/admin/customers" />

      <div className="bg-card border rounded-xl p-6 space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-3">
            Upload a CSV with columns: <code className="bg-muted px-1 rounded">email</code>,{" "}
            <code className="bg-muted px-1 rounded">name</code> (optional),{" "}
            <code className="bg-muted px-1 rounded">phone</code> (optional). Existing emails are skipped.
          </p>
          <a
            href="data:text/csv;charset=utf-8,email,name,phone%0Aexample@email.com,John Doe,01700000000"
            download="customers_template.csv"
            className="text-sm underline text-bunny-blue"
          >
            Download template CSV
          </a>
        </div>

        <input
          aria-label="CSV file"
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:px-3 file:py-1.5 file:rounded file:border file:text-sm file:bg-muted"
        />

        <button
          onClick={handleSubmit}
          disabled={!file || loading}
          className="w-full min-h-10 bg-primary text-primary-foreground rounded-xl text-sm disabled:opacity-40"
        >
          {loading ? "Importing…" : "Import"}
        </button>
      </div>

      {result && (
        <div className="mt-4 bg-card border rounded-xl p-4 space-y-2">
          <p className="font-medium">Import complete</p>
          <p className="text-sm text-success">✓ {result.imported} imported</p>
          <p className="text-sm text-muted-foreground">— {result.skipped} skipped (already exist)</p>
          {result.errors.length > 0 && (
            <div className="mt-2">
              <p className="text-sm font-medium text-danger">Errors:</p>
              <ul className="text-xs text-danger list-disc list-inside">
                {result.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
