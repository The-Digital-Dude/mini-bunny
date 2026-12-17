import { notFound } from "next/navigation"
import prisma from "@/lib/prisma"
import { CHANNEL_LABEL } from "@/lib/channels"
import PrintButton from "./PrintButton"
import { buildWaLink } from "@/lib/whatsapp"

export const dynamic = "force-dynamic"

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const o = await prisma.order.findUnique({ where: { id }, include: { items: true, statusLogs: { orderBy: { createdAt: "asc" } } } })
  if (!o) notFound()
  const money = (n: unknown) => `৳${Number(n).toLocaleString()}`
  const due = Number(o.total) - Number(o.amountPaid)
  // payment lines recorded at sale time, e.g. "Payment received ৳500 via BKASH (trx ABC)"
  const payLines = o.statusLogs
    .map((l) => l.note?.match(/^Payment received ৳([\d,]+) via (\w+)/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ amount: m[1], method: m[2] }))
  const receiptText = [
    `Mini Bunny - Order ${o.orderNumber}`,
    ...o.items.map((i) => `${i.quantity} x ${i.productName}${i.size !== "Default" ? ` (${i.size})` : ""} = ${money(Number(i.price) * i.quantity)}`),
    Number(o.discount) > 0 ? `Discount: -${money(o.discount)}` : "",
    `Total: ${money(o.total)}`,
    ...(payLines.length > 1 ? payLines.map((p) => `Paid (${p.method}): ৳${p.amount}`) : []),
    `Paid: ${money(o.amountPaid)}`,
    due > 0 ? `Due: ${money(due)}` : "",
    "Thank you for shopping with us!",
  ].filter(Boolean).join("\n")

  return (
    <div className="mx-auto max-w-[320px] bg-white p-4 text-[13px] text-black print:max-w-none print:p-0">
      <style>{`@media print { @page { size: 80mm auto; margin: 4mm } body * { visibility: hidden } #receipt, #receipt * { visibility: visible } #receipt { position: absolute; left: 0; top: 0; width: 72mm } }`}</style>
      <div id="receipt" className="space-y-2 font-mono">
        <div className="text-center">
          <p className="text-lg font-extrabold">Mini Bunny</p>
          <p className="text-[11px]">Baby &amp; Kids Boutique</p>
        </div>
        <div className="border-t border-dashed pt-2 text-[12px]">
          <p>Order: {o.orderNumber}</p>
          <p>{new Date(o.createdAt).toLocaleString("en-GB")}</p>
          <p>Source: {CHANNEL_LABEL[o.channel] || o.channel}</p>
          <p>{o.shippingName} · {o.shippingPhone}</p>
        </div>
        <div className="border-t border-dashed pt-2 space-y-1">
          {o.items.map((i) => (
            <div key={i.id}>
              <p>{i.productName}</p>
              <p className="flex justify-between text-[12px]">
                <span>{i.quantity} × {money(i.price)} {i.size !== "Default" ? `(${i.size})` : ""}</span>
                <span>{money(Number(i.price) * i.quantity)}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed pt-2 space-y-0.5">
          <p className="flex justify-between"><span>Subtotal</span><span>{money(o.subtotal)}</span></p>
          {Number(o.discount) > 0 && <p className="flex justify-between"><span>Discount</span><span>-{money(o.discount)}</span></p>}
          {Number(o.shippingCharge) > 0 && <p className="flex justify-between"><span>Delivery</span><span>{money(o.shippingCharge)}</span></p>}
          <p className="flex justify-between text-base font-extrabold"><span>TOTAL</span><span>{money(o.total)}</span></p>
          {payLines.length > 1 ? (
            <>
              {payLines.map((p, i) => (
                <p key={i} className="flex justify-between"><span>Paid ({p.method})</span><span>৳{p.amount}</span></p>
              ))}
              <p className="flex justify-between font-semibold"><span>Total paid</span><span>{money(o.amountPaid)}</span></p>
            </>
          ) : (
            <p className="flex justify-between"><span>Paid ({o.paymentMethod})</span><span>{money(o.amountPaid)}</span></p>
          )}
          {due > 0 && <p className="flex justify-between font-bold"><span>DUE</span><span>{money(due)}</span></p>}
        </div>
        <p className="border-t border-dashed pt-2 text-center text-[11px]">Thank you for shopping with us!</p>
      </div>
      <PrintButton orderId={o.id} waLink={buildWaLink(o.shippingPhone, receiptText)} />
    </div>
  )
}
