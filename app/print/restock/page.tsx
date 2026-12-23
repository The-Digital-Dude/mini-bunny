import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { reorderRows } from "@/lib/reorder"
import PrintButton from "../orders/[id]/packing-slip/PrintButton"

/** Supplier order list on paper: no costs or sales figures. */
export default async function RestockPrintPage({ searchParams }: { searchParams: Promise<{ lookback?: string; cover?: string }> }) {
  const session = await auth()
  if (session?.user?.role !== "ADMIN") redirect("/login")
  const sp = await searchParams
  const lookback = Math.min(90, Math.max(1, Number(sp.lookback) || 30))
  const cover = Math.min(90, Math.max(1, Number(sp.cover) || 30))
  const rows = await reorderRows(lookback, cover)
  return (
    <html>
      <head>
        <title>Restock list</title>
        <style>{`
          @page { size: A4; margin: 12mm; }
          body { font-family: system-ui, sans-serif; font-size: 12px; color: #000; background: #fff; max-width: 190mm; margin: 0 auto; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #999; padding: 4px 6px; text-align: left; }
          tr { break-inside: avoid; }
          @media print { button { display: none; } }
        `}</style>
      </head>
      <body>
        <h2>Restock list · {new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}</h2>
        <table>
          <thead><tr><th>Code</th><th>Product</th><th>Option</th><th>In stock</th><th>Order qty</th><th>Received</th></tr></thead>
          <tbody>
            {rows.map(({ v, suggested }) => (
              <tr key={v.id}>
                <td>{v.sku}</td>
                <td>{v.product.name}</td>
                <td>{[v.size, v.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / ")}</td>
                <td>{v.stock}</td>
                <td><b>{suggested}</b></td>
                <td />
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p>Nothing to reorder.</p>}
        <PrintButton />
      </body>
    </html>
  )
}
