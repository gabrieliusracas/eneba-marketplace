import { useEffect, useEffectEvent, useState } from 'react'
import { ApiError, request, type Resource } from '../api/client'
import type { CatalogProduct } from '../products/catalogProduct'
import { useSettings } from './settings'

export function useSearchSuggestions(query: string, open: boolean) {
  const { settings, refresh } = useSettings()
  const valid = query.length >= 2 && query.length <= (settings?.catalog.max_search_length ?? Infinity)
  const limit = Math.min(5, settings?.catalog.max_per_page ?? 5)
  const [result, setResult] = useState<{ query: string; products: CatalogProduct[] | null }>()
  const refreshSettings = useEffectEvent(() => refresh())

  useEffect(() => {
    if (!open || !valid) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, per_page: String(limit) })
        const { data } = await request<Resource<CatalogProduct[]>>('/api/products?' + params, {
          signal: controller.signal,
        })
        if (!controller.signal.aborted) setResult({ query, products: data })
      } catch (error) {
        if (controller.signal.aborted) return
        setResult({ query, products: null })
        if (error instanceof ApiError && error.status === 422) refreshSettings()
      }
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, valid, limit, open])

  return { valid, products: valid && result?.query === query ? result.products : undefined }
}

export function searchUrl(query: string) {
  return query ? '/catalog?' + new URLSearchParams({ q: query }) : '/catalog'
}
