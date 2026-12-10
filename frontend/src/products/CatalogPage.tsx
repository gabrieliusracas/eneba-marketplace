import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { request, type Resource } from '../api/client'
import { ProductCard } from './ProductCard'
import type { CatalogProduct } from './catalogProduct'

type CatalogRead =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; products: CatalogProduct[] }

function CatalogResults() {
  const [read, setRead] = useState<CatalogRead>({ status: 'loading' })
  const { status } = read

  useEffect(() => {
    if (status !== 'loading') return

    const controller = new AbortController()
    request<Resource<CatalogProduct[]>>('/api/products', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setRead({ status: 'ready', products: data })
      })
      .catch(() => {
        if (!controller.signal.aborted) setRead({ status: 'error' })
      })
    return () => controller.abort()
  }, [status])

  if (read.status === 'ready') {
    if (read.products.length === 0) return <p role="status">No games available.</p>

    return (
      <ul className="product-grid" role="list">
        {read.products.map((product) => (
          <li key={product.id}><ProductCard product={product} /></li>
        ))}
      </ul>
    )
  }

  if (read.status === 'error') {
    return (
      <div>
        <p role="status">The games couldn’t load.</p>
        <button type="button" className="min-h-11 underline"
          onClick={() => setRead({ status: 'loading' })}>Retry</button>
      </div>
    )
  }

  return <p role="status">Loading games…</p>
}

export function CatalogPage() {
  const [params] = useSearchParams()
  const query = params.get('q')
  const platform = params.get('platform')

  return (
    <>
      <h1 className="section-heading">Catalog</h1>
      {query && <p className="wrap-anywhere">Search for “{query}”</p>}
      {query || platform ? <p>Filtered results are coming soon.</p> : <CatalogResults />}
    </>
  )
}
