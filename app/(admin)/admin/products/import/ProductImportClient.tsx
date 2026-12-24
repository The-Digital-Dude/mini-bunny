"use client"

import { apiAction } from "@/components/admin/ui/apiAction"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, CheckCircle, XCircle, AlertCircle } from "lucide-react"

const REQUIRED_COLS = ["name", "price", "category", "sku", "size", "color"]
const ALL_COLS = [...REQUIRED_COLS, "slug", "comparePrice", "tags", "stock", "costPrice", "variantPrice", "imageUrl"]

type ParsedRow = Record<string, string>
type Result = { row: number; status: "ok" | "error" | "skip"; message?: string }

// Quoted values may hold commas, quotes ("") and line breaks.
function splitCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = "", quoted = false
  const src = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (src[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = "" }
    else if (c === ",") { row.push(cell); cell = "" }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++
      row.push(cell); rows.push(row); row = []; cell = ""
    } else cell += c
  }
  row.push(cell); rows.push(row)
  return rows.filter(r => r.some(v => v.trim()))
}

function parseCSV(text: string): ParsedRow[] {
  const [head, ...lines] = splitCSV(text)
  if (!head || !lines.length) return []
  // map headers back to the names the server reads (comparePrice, costPrice...)
  const headers = head.map(h => {
    const key = h.trim().toLowerCase().replace(/[\s_]+/g, "")
    return ALL_COLS.find(c => c.toLowerCase() === key) ?? h.trim().toLowerCase().replace(/\s+/g, "_")
  })
  return lines.map(vals => Object.fromEntries(headers.map((h, i) => [h, (vals[i] ?? "").trim()])))
}

export default function ProductImportClient() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [results, setResults] = useState<Result[]>([])
  const [summary, setSummary] = useState<{ total: number; created: number; skipped: number; errors: number; dryRun: boolean } | null>(null)
  const [loading, setLoading] = useState(false)
  const [fileName, setFileName] = useState("")

  function load(file?: File) {
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = ev => {
      const text = ev.target?.result as string
      const parsed = parseCSV(text)
      setRows(parsed)
      setHeaders(parsed[0] ? Object.keys(parsed[0]) : [])
      setResults([])
      setSummary(null)
    }
    reader.readAsText(file)
  }

  async function run(dryRun: boolean) {
    if (!rows.length) return
    if (!dryRun && !(await confirmDialog({ title: `Import ${rows.length} rows?`, description: "This adds products to the shop. Run a test first if you have not.", confirmLabel: "Import" }))) return
    setLoading(true)
    const res = await apiAction("/api/admin/products/import", { body: { rows, dryRun }, error: "Import failed" })
    setLoading(false)
    if (!res.ok) return
    const data = res.data
    setResults(data.results || [])
    setSummary({ total: data.total, created: data.created, skipped: data.skipped, errors: data.errors, dryRun: data.dryRun })
  }

  const missingCols = REQUIRED_COLS.filter(c => !headers.includes(c))

  return (
    <div className="space-y-6">
      {/* Template download */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-bunny-soft">
        <div>
          <p className="text-sm font-medium">CSV Template</p>
          <p className="text-xs text-muted-foreground">Required: {REQUIRED_COLS.join(", ")}</p>
          <p className="text-xs text-muted-foreground">Optional: slug, comparePrice, tags, stock, costPrice, variantPrice, imageUrl</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => {
          const csv = ALL_COLS.join(",") + '\nExample T-Shirt,1500,Tops,TSHIRT-001,M,White,,,"summer, casual",50,800,,\n'
          const blob = new Blob([csv], { type: "text/csv" })
          const url = URL.createObjectURL(blob)
          const a = document.createElement("a"); a.href = url; a.download = "product_import_template.csv"; a.click()
        }}>
          <FileText className="h-4 w-4 mr-2" /> Download Template
        </Button>
      </div>

      {/* Upload area */}
      <div
        onClick={() => fileRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files?.[0]) }}
        className="border-2 border-dashed border-muted-foreground/30 rounded-xl p-10 text-center cursor-pointer hover:border-primary transition-colors"
      >
        <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
        <p className="font-medium">{fileName || "Click to upload CSV file"}</p>
        <p className="text-sm text-muted-foreground mt-1">UTF-8 encoded, comma-separated</p>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => load(e.target.files?.[0])} />
      </div>

      {/* Preview */}
      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{rows.length} rows detected</p>
            {missingCols.length > 0 && (
              <p className="text-sm text-destructive">Missing required columns: {missingCols.join(", ")}</p>
            )}
          </div>

          <div className="overflow-x-auto rounded-md border">
            <table className="text-xs w-full">
              <thead className="bg-muted/30 border-b">
                <tr>{headers.map(h => <th key={h} className={`px-3 py-2 text-left font-medium ${REQUIRED_COLS.includes(h) ? "text-foreground" : "text-muted-foreground"}`}>{h}{REQUIRED_COLS.includes(h) ? " *" : ""}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {rows.slice(0, 5).map((row, i) => (
                  <tr key={i}>{headers.map(h => <td key={h} className="px-3 py-2 truncate max-w-[120px]">{row[h]}</td>)}</tr>
                ))}
              </tbody>
            </table>
            {rows.length > 5 && <p className="text-xs text-muted-foreground px-3 py-2">…and {rows.length - 5} more rows</p>}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => run(true)} disabled={loading || missingCols.length > 0}>
              {loading ? "Running..." : "Test run (nothing is saved)"}
            </Button>
            <Button onClick={() => run(false)} disabled={loading || missingCols.length > 0} >
              {loading ? "Importing..." : `Import ${rows.length} rows`}
            </Button>
          </div>
        </div>
      )}

      {/* Results */}
      {summary && (
        <div className="space-y-3">
          <div className="flex gap-3 flex-wrap">
            <Badge variant="outline">{summary.dryRun ? "Test run" : "Imported"}</Badge>
            <Badge variant="default" >{summary.created} {summary.dryRun ? "would create" : "created"}</Badge>
            <Badge variant="secondary">{summary.skipped} skipped</Badge>
            {summary.errors > 0 && <Badge variant="destructive">{summary.errors} errors</Badge>}
          </div>
          <div className="rounded-md border overflow-hidden max-h-60 overflow-y-auto">
            {results.map(r => (
              <div key={r.row} className={`flex items-center gap-3 px-3 py-2 text-sm border-b last:border-0 ${r.status === "error" ? "bg-danger-soft" : r.status === "skip" ? "bg-warning-soft" : "bg-success-soft"}`}>
                {r.status === "ok" ? <CheckCircle className="h-4 w-4 text-success shrink-0" /> : r.status === "skip" ? <AlertCircle className="h-4 w-4 text-warning shrink-0" /> : <XCircle className="h-4 w-4 text-danger shrink-0" />}
                <span className="text-muted-foreground w-12 shrink-0">Row {r.row}</span>
                <span>{r.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
