import { useCallback, useEffect, useRef, useState } from "react"
import { api } from "./api"
import type { Product } from "./types"

/** A list that loads a page at a time. `path` carries the filters; changing it starts again. */
export function usePaged<R extends { id: string }>(path: string, key: string, reload = 0, delay = 0) {
  const [rows, setRows] = useState<R[]>([])
  const [more, setMore] = useState(false)
  const [first, setFirst] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const page = useRef(1)
  const latest = useRef(0)

  const load = useCallback(async (next = 1) => {
    const mine = ++latest.current
    setLoading(true)
    setError("")
    try {
      const out = await api<any>(`${path}&page=${next}`)
      // a slower, older search must not overwrite a newer one
      if (mine !== latest.current) return
      page.current = next
      setMore(out.more)
      if (next === 1) setFirst(out)
      const got: R[] = out[key]
      setRows((old) => (next === 1 ? got : [...old, ...got.filter((r) => !old.some((x) => x.id === r.id))]))
    } catch (e: any) {
      if (mine === latest.current) setError(e.message)
    } finally {
      if (mine === latest.current) setLoading(false)
    }
  }, [path, key])

  useEffect(() => {
    const t = setTimeout(() => load(1), delay)
    return () => clearTimeout(t)
  }, [load, reload, delay])

  return { rows, first, loading, error, refresh: () => load(1), next: () => { if (more && !loading) load(page.current + 1) } }
}

export const useProducts = (query: string, view = "", reload = 0) =>
  usePaged<Product>(`/api/app/products?view=${view}&q=${encodeURIComponent(query)}`, "products", reload, query ? 400 : 0)
