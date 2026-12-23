import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import PrintButton from "../[id]/packing-slip/PrintButton"

const money = (n: unknown) => `৳${Number(n).toLocaleString("en-BD")}`

/** One invoice per page for the orders ticked in the list. */
export default async function BulkInvoicePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const session = await auth()
  if (!session?.user || (session.user as any).role !== "ADMIN") redirect("/login")
  const ids = ((await searchParams).ids || "").split(",").filter(Boolean).slice(0, 100)
  const [found, settings] = await Promise.all([
    prisma.order.findMany({ where: { id: { in: ids } }, include: { items: true } }),
    prisma.setting.findMany({ where: { key: { in: ["store_name", "support_phone"] } } }),
  ])
  const orders = ids.map((id) => found.find((o) => o.id === id)).filter(Boolean) as typeof found
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))

  return (
    <html>
      <head>
        <title>{`Invoices (${orders.length})`}</title>
        <style>{`
          @page { size: A4; margin: 14mm; }
          body { margin: 0; font-family: system-ui, sans-serif; font-size: 13px; color: #000; background: #fff; }
          section { max-width: 180mm; margin: 0 auto; padding: 8mm 0; break-after: page; }
          section:last-of-type { break-after: auto; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border-bottom: 1px solid #ccc; padding: 6px 4px; text-align: left; }
          td.n, th.n { text-align: right; }
          .top { display: flex; justify-content: space-between; gap: 16px; }
          @media print { button { display: none; } }
        `}</style>
      </head>
      <body>
        {!orders.length && <p>No orders selected.</p>}
        {orders.map((o) => (
          <section key={o.id}>
            <div className="top">
              <div>
                <h2>{map.store_name || "Mini Bunny"}</h2>
                <p>{map.support_phone}</p>
              </div>
              <div>
                <p><b>Invoice {o.orderNumber}</b></p>
                <p>{o.createdAt.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })}</p>
              </div>
            </div>
            <p><b>{o.shippingName}</b><br />{o.shippingPhone}<br />{[o.shippingAddress, o.shippingArea, o.shippingDistrict].filter(Boolean).join(", ")}</p>
            <table>
              <thead><tr><th>Item</th><th className="n">Qty</th><th className="n">Price</th><th className="n">Amount</th></tr></thead>
              <tbody>
                {o.items.map((i) => ({ ...i, quantity: i.deliveredQuantity ?? i.quantity })).filter((i) => i.quantity > 0).map((i) => (
                  <tr key={i.id}>
                    <td>{i.productName} {[i.color, i.size].filter((x) => x && x !== "Default").join(" / ")}</td>
                    <td className="n">{i.quantity}</td>
                    <td className="n">{money(i.price)}</td>
                    <td className="n">{money(Number(i.price) * i.quantity)}</td>
                  </tr>
                ))}
                <tr><td colSpan={3} className="n">Delivery</td><td className="n">{money(o.shippingCharge)}</td></tr>
                {Number(o.discount) > 0 && <tr><td colSpan={3} className="n">Discount</td><td className="n">-{money(o.discount)}</td></tr>}
                <tr><td colSpan={3} className="n"><b>Total</b></td><td className="n"><b>{money(o.total)}</b></td></tr>
                {Number(o.amountPaid) > 0 && <tr><td colSpan={3} className="n">Paid</td><td className="n">{money(o.amountPaid)}</td></tr>}
              </tbody>
            </table>
          </section>
        ))}
        <PrintButton />
      </body>
    </html>
  )
}
