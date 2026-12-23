import type { Prisma } from "@prisma/client"
import { bdDate } from "@/lib/bdTime"

/**
 * Next order number, from the highest one used (not the row count), so deleting an
 * order never causes a duplicate. The lock makes two orders placed together wait in turn.
 * Must be called inside the transaction that creates the order.
 */
export async function nextOrderNumber(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(720001)`
  const rows = await tx.$queryRaw<{ n: number | null }[]>`
    SELECT max(substring("orderNumber" from '^ORD-[0-9]{4}-([0-9]+)$')::int) AS n FROM orders`
  return `ORD-${bdDate().slice(0, 4)}-${String((rows[0]?.n ?? 0) + 1).padStart(4, "0")}`
}
