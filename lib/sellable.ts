import type { Prisma } from "@prisma/client"

/**
 * Hides the empty copies left behind by the duplicate merge. A copy that was later
 * switched back on with a size of its own is a real product again, whatever its old tag says.
 */
export const NOT_DEAD_COPY: Prisma.ProductWhereInput = {
  OR: [
    { tags: null },
    { NOT: { tags: { contains: "merged-into-" } } },
    { isActive: true, variants: { some: { isArchived: false } } },
  ],
}
