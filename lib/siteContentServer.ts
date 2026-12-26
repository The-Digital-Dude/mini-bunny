import { cache } from "react"
import prisma from "@/lib/prisma"
import { withDefaults } from "@/lib/siteContent"

export const getContent = cache(async (key: "home" | "gifts" | "lookbook" | "store" | "sizes" | "chat" | "topbar") => {
  const row = await prisma.setting.findUnique({ where: { key: `content_${key}` } }).catch(() => null)
  return withDefaults(key, row?.value)
})
