import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import LabelsClient from "./LabelsClient"

export const dynamic = "force-dynamic"

export default async function LabelsPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/login")
  const variants = await prisma.productVariant.findMany({
    select: { id: true, sku: true, size: true, color: true, price: true, stock: true, product: { select: { name: true, price: true } } },
    orderBy: { sku: "asc" },
    take: 2000,
  })
  return (
    <LabelsClient
      rows={variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.product.name,
        variant: [v.size, v.color].filter((x) => x && x !== "Default" && x !== "One Size").join(" / "),
        price: Number(v.price ?? v.product.price),
        stock: v.stock,
      }))}
    />
  )
}
