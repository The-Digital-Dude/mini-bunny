/**
 * Photos are labelled with the choice they show, as "size / color" (the product page
 * uses the same label). A line for a size or colour shows its photo, else the first one.
 */
type Photo = { url: string; alt?: string | null }

export function variantImage(images: Photo[] | undefined | null, size?: string | null, color?: string | null): string | undefined {
  const s = size && size !== "One Size" ? size : ""
  const c = color && color !== "Default" ? color : ""
  // the full label first, then a photo labelled with only the colour or only the size
  for (const label of [[s, c].filter(Boolean).join(" / "), c, s]) {
    const hit = label && images?.find((i) => i.alt?.trim().toLowerCase() === label.toLowerCase())
    if (hit) return hit.url
  }
  return images?.[0]?.url
}

/** Puts each order line's own photo first, for screens that show `product.images[0]`. */
export function withLinePhotos<O extends { items: any[] } | null>(order: O): O {
  for (const item of order?.items ?? []) {
    const images = item.product?.images
    if (!images?.length) continue
    const url = variantImage(images, item.size, item.color)
    item.product = { ...item.product, images: [...images].sort((a: Photo, b: Photo) => Number(b.url === url) - Number(a.url === url)) }
  }
  return order
}
