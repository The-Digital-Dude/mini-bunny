import type { Prisma } from "@prisma/client"

// shared by the app's Today counts and the list each one opens, so the two always agree
export const TO_BOOK: Prisma.OrderWhereInput = { status: { in: ["CONFIRMED", "PROCESSING", "PACKED"] }, delivery: null, channel: { not: "POS" } }
export const HELD: Prisma.OrderWhereInput = { status: "SHIPPED", delivery: { status: { contains: "hold", mode: "insensitive" } } }
