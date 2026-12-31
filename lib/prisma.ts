import { PrismaClient } from '@prisma/client'
import { hideArchived } from '@/lib/archived'

function getEnhancedDatabaseUrl() {
  const url = process.env.DATABASE_URL
  if (!url) return undefined

  try {
    const parsed = new URL(url)
    // Supabase PgBouncer: increase connection limit & pool timeout to prevent P2024 connection pool timeouts during builds
    if (!parsed.searchParams.has('connection_limit')) {
      parsed.searchParams.set('connection_limit', '10')
    }
    if (!parsed.searchParams.has('pool_timeout')) {
      parsed.searchParams.set('pool_timeout', '30')
    }
    return parsed.toString()
  } catch {
    return url
  }
}

const prismaClientSingleton = () => {
  const url = getEnhancedDatabaseUrl()
  const client = new PrismaClient(
    url ? { datasources: { db: { url } } } : undefined
  )
  // some browser code imports this file without ever querying; extending there would throw
  if (typeof window !== 'undefined') return client
  // same shape as the plain client, so the rest of the code is unchanged
  return client.$extends({
    query: { $allOperations: ({ model, operation, args, query }) => query(hideArchived(model, operation, args)) },
  }) as unknown as PrismaClient
}

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>
}

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

export default prisma

globalThis.prismaGlobal = prisma
