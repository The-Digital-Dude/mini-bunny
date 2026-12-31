"use client"

import { Button } from "@/components/admin/ui/Button"
import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { StatusBadge } from "@/components/admin/ui/StatusBadge"
import { EmptyState } from "@/components/admin/ui/EmptyState"
import { Edit, Trash2, ShoppingBag, Package, ExternalLink, MoreVertical } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

export default function ProductsTable({ products }: { products: any[] }) {
  const router = useRouter()
  // saving a product comes back to this page, size and filters
  const query = useSearchParams().toString()
  useEffect(() => { sessionStorage.setItem("mb-products-list", query) }, [query])
  const [deleting, setDeleting] = useState<string | null>(null)

  const [ticked, setTicked] = useState<string[]>([])
  const chosen = ticked.filter((id) => products.some((p) => p.id === id))

  const remove = async (list: { id: string; name: string }[]) => {
    const many = list.length > 1
    if (!(await confirmDialog({ title: many ? `Permanently delete ${list.length} products?` : `Permanently delete ${list[0].name}?`, description: "This cannot be undone. Past orders keep their record of the item.", confirmLabel: "Delete permanently", tone: "danger", requireText: "DELETE" }))) return
    let done = 0
    for (const p of list) {
      setDeleting(p.id)
      const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" }).catch(() => null)
      if (res?.ok) done++
      else toast.error(`Could not delete ${p.name}: ${(await res?.json().catch(() => null))?.error || "try again"}`)
    }
    setDeleting(null)
    setTicked([])
    if (done) toast.success(`${done} ${done === 1 ? "product" : "products"} deleted`)
    router.refresh()
  }

  if (products.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="No products found"
        description="No catalog items matched your active search or stage filter."
        className="border-0 rounded-none py-14"
        action={
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-warning text-xs font-semibold text-white hover:bg-warning transition-colors shadow-2xs"
          >
            <span>Add New Product</span>
          </Link>
        }
      />
    )
  }

  return (
    <div className="overflow-x-auto">
      <div className="flex min-h-12 flex-wrap items-center gap-3 border-b border-border px-5 py-2 text-xs">
        <label className="flex cursor-pointer items-center gap-2 font-semibold">
          <input type="checkbox" checked={chosen.length === products.length} onChange={(e) => setTicked(e.target.checked ? products.map((p) => p.id) : [])} />
          Select all on this page
        </label>
        {chosen.length > 0 && (
          <Button variant="danger" size="sm" disabled={!!deleting} onClick={() => remove(products.filter((p) => chosen.includes(p.id)))}>Delete {chosen.length} permanently</Button>
        )}
      </div>
      <table className="admin-table-cards w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border bg-muted/75 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <th className="py-3.5 pl-5 pr-3">Product</th>
            <th className="py-3.5 px-3">Category</th>
            <th className="py-3.5 px-3">Price</th>
            <th className="py-3.5 px-3">Inventory</th>
            <th className="py-3.5 px-3">Status</th>
            <th className="py-3.5 pr-5 pl-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card text-xs text-foreground">
          {products.map((product) => {
            const totalStock = (product.variants || []).reduce(
              (acc: number, v: any) => acc + (v.stock || 0),
              0
            )
            const thumbnail =
              product.images?.[0] || product.featuredImage || "/placeholder-product.png"

            return (
              <tr
                key={product.id}
                className="transition-colors duration-150 hover:bg-muted/80 group"
              >
                {/* Product Name & Image */}
                <td className="py-3.5 pl-5 pr-3">
                  <input type="checkbox" className="float-left mr-3 mt-3" aria-label={`Select ${product.name}`} checked={chosen.includes(product.id)} onChange={(e) => setTicked(e.target.checked ? [...chosen, product.id] : chosen.filter((x) => x !== product.id))} />
                  <div className="flex items-center gap-3">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                      {product.images?.[0] ? (
                        <Image
                          src={product.images[0]}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <ShoppingBag className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="font-semibold text-foreground hover:text-bunny-blue transition-colors line-clamp-1"
                      >
                        {product.name}
                      </Link>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                        {product.brand?.name && (
                          <span className="font-medium text-muted-foreground">
                            {product.brand.name} ·
                          </span>
                        )}
                        <span>{product.variants?.length || 0} sizes/variants</span>
                      </div>
                    </div>
                  </div>
                </td>

                {/* Category */}
                <td data-label="Category" className="py-3.5 px-3">
                  <span className="inline-flex items-center rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-foreground">
                    {product.category?.name || "Uncategorized"}
                  </span>
                </td>

                {/* Price */}
                <td data-label="Price" className="py-3.5 px-3 font-heading font-bold text-foreground whitespace-nowrap">
                  ৳{Number(product.price).toLocaleString()}
                </td>

                {/* Inventory / Stock */}
                <td data-label="Inventory" className="py-3.5 px-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 font-heading font-bold text-xs",
                        totalStock === 0
                          ? "text-danger"
                          : totalStock <= 5
                          ? "text-warning"
                          : "text-foreground"
                      )}
                    >
                      {totalStock} in stock
                    </span>
                  </div>
                </td>

                {/* Visibility Status */}
                <td data-label="Status" className="py-3.5 px-3">
                  <StatusBadge
                    status={
                      product.isActive
                        ? totalStock === 0
                          ? "OUT_OF_STOCK"
                          : "ACTIVE"
                        : "INACTIVE"
                    }
                    size="sm"
                  />
                </td>

                {/* Actions */}
                <td className="py-3.5 pr-5 pl-3 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      href={`/shop/${product.slug}`}
                      target="_blank"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:border-border hover:text-foreground transition-all shadow-2xs"
                      title="View on storefront" aria-label={`View ${product.name} in the shop`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:border-border hover:text-bunny-blue hover:bg-secondary transition-all shadow-2xs"
                      title="Edit product" aria-label={`Edit ${product.name}`}
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      onClick={() => remove([product])}
                      disabled={deleting === product.id}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-danger hover:border-danger-line hover:bg-danger-soft hover:text-danger transition-all shadow-2xs disabled:opacity-50"
                      title="Delete product" aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
