import { useCallback, useEffect, useRef, useState } from "react"
import { api } from "./api"

/** A searchable product list that loads a page at a time. */
export function useProducts(query: string, reload = 0) {
  const [rows, setRows] = useState<import("./types").Product[]>([])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const page = useRef(1)
  const latest = useRef(0)

  const load = useCallback(async (next = 1) => {
    const mine = ++latest.current
    setLoading(true)
    setError("")
    try {
      const out = await api<{ products: import("./types").Product[]; more: boolean }>(`/api/app/products?page=${next}&q=${encodeURIComponent(query)}`)
      // a slower, older search must not overwrite a newer one
      if (mine !== latest.current) return
      page.current = next
      setMore(out.more)
      setRows((old) => (next === 1 ? out.products : [...old, ...out.products.filter((p) => !old.some((x) => x.id === p.id))]))
    } catch (e: any) {
      if (mine === latest.current) setError(e.message)
    } finally {
      if (mine === latest.current) setLoading(false)
    }
  }, [query])

  useEffect(() => {
    const t = setTimeout(() => load(1), query ? 400 : 0)
    return () => clearTimeout(t)
  }, [load, query, reload])

  return { rows, loading, error, refresh: () => load(1), next: () => { if (more && !loading) load(page.current + 1) } }
}
