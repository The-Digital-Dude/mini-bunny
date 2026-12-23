/** Reads rows copied from a spreadsheet (tab separated) or a CSV file, with quoted multi-line cells. */
export function parseTable(text: string): string[][] {
  const sep = text.includes("\t") ? "\t" : ","
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch !== '"') cell += ch
      else if (text[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (ch === '"' && cell === "") quoted = true
    else if (ch === sep) { row.push(cell); cell = "" }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = "" }
    else if (ch !== "\r") cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const BANGLA = "০১২৩৪৫৬৭৮৯"
export const latinDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BANGLA.indexOf(d)))

export type SheetRow = {
  line: number
  sl: string
  name: string
  phone: string
  address: string
  codes: { code: string; quantity: number }[]
  price: number | null
  total: number | null
  note: string
}

const money = (s = "") => {
  const clean = latinDigits(s).replace(/[,৳\s]/g, "")
  return clean && !Number.isNaN(Number(clean)) ? Number(clean) : null
}

/** Columns: SL, Name, Phone, Address, Product codes, Quantity, Price, Price with courier, notes... */
export function readOrderSheet(text: string): SheetRow[] {
  return parseTable(text).flatMap((c, i) => {
    const [sl = "", name = "", phone = "", address = "", codes = "", , price = "", total = "", ...notes] = c.map((x) => x.trim())
    if (!codes || (!name && !phone) || /code/i.test(codes)) return []
    let digits = latinDigits(phone).replace(/\D/g, "").replace(/^880/, "0")
    if (digits.length === 10 && digits.startsWith("1")) digits = `0${digits}`
    return [{
      line: i + 1,
      sl,
      name,
      phone: digits,
      address,
      codes: codes.split(/[,\n+]+/).map((p) => p.trim()).filter(Boolean).map((p) => {
        const m = p.match(/^(.*?)\s*(?:\*\s*(\d+))?$/)!
        return { code: m[1].trim(), quantity: Number(m[2] || 1) }
      }),
      price: money(price),
      total: money(total),
      // text left in the price columns ("exchange", "paid") is a note too
      note: [money(price) === null ? price : "", money(total) === null ? total : "", ...notes].filter(Boolean).join(" · "),
    }]
  })
}
