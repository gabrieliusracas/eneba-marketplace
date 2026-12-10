import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ApiError, request, type Resource } from '../api/client'
import { useSettings } from '../app/settings'
import { CatalogFilters } from './CatalogFilters'
import { ProductCard } from './ProductCard'
import type { CatalogProduct } from './catalogProduct'
import './catalog.css'

type CatalogResponse = Resource<CatalogProduct[]> & {
  meta: { current_page: number; last_page: number; total: number }
}

type CatalogRead = {
  locationKey: string
  attempt: number
  result: { data: CatalogResponse } | { error: unknown }
}

const catalogFields = ['q', 'platform', 'region', 'min_price_minor', 'max_price_minor', 'sort', 'page', 'per_page']

function paginationItems(current: number, last: number) {
  if (last <= 5) return Array.from({ length: last }, (_, index) => index + 1)
  if (current <= 3) return [1, 2, 3, 'after', last]
  if (current >= last - 2) return [1, 'before', last - 2, last - 1, last]
  return [1, 'before', current, 'after', last]
}

export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const { key: locationKey } = useLocation()
  const { settings, refresh } = useSettings()
  const resultsStatus = useRef<HTMLParagraphElement>(null)
  const [read, setRead] = useState<CatalogRead>()
  const [attempt, setAttempt] = useState(0)
  const apiParams = new URLSearchParams()
  for (const field of catalogFields) {
    const value = params.get(field)
    if (value !== null) apiParams.set(field, value)
  }
  const query = apiParams.toString()
  const search = params.get('q')?.trim()
  const pending = read?.locationKey !== locationKey || read.attempt !== attempt
  const response = read?.result && 'data' in read.result ? read.result.data : undefined
  const error = !pending && read && 'error' in read.result ? read.result.error : undefined
  const validation = error instanceof ApiError && error.status === 422 ? error.problem.errors : undefined
  const invalidFields = Object.keys(validation ?? {})
  const recovery = new URLSearchParams(params)
  for (const field of invalidFields) recovery.delete(field)
  recovery.delete('page')

  const refreshStaleSettings = useEffectEvent((failure: unknown) => {
    if (!(failure instanceof ApiError) || failure.status !== 422) return

    const fields = failure.problem.errors ?? {}
    if (fields.q || fields.page || fields.per_page) refresh()
  })

  useEffect(() => {
    const controller = new AbortController()
    request<CatalogResponse>('/api/products?' + query, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setRead({ locationKey, attempt, result: { data } })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setRead({ locationKey, attempt, result: { error } })
        refreshStaleSettings(error)
      })

    return () => controller.abort()
  }, [locationKey, query, attempt])

  function changeFilters(next: URLSearchParams) {
    if (next.toString() !== params.toString()) setParams(next)
  }

  function pageUrl(page: number) {
    const next = new URLSearchParams(params)
    if (page === 1) next.delete('page')
    else next.set('page', String(page))
    return { pathname: '/catalog', search: next.toString() }
  }

  function focusResults(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      resultsStatus.current?.focus()
    }
  }

  const total = response?.meta.total ?? 0
  const currentPage = response?.meta.current_page ?? 1
  const lastPage = response?.meta.last_page ?? 1
  const reachablePage = Math.min(lastPage, settings?.catalog.max_page ?? lastPage)
  const outOfRange = currentPage > lastPage

  return (
    <>
      <h1 className="section-heading">Catalog</h1>
      {search && <p className="catalog-query">Search for “{search}”</p>}
      <CatalogFilters params={params} onChange={changeFilters} />

      <p className="catalog-status" role="status" ref={resultsStatus} tabIndex={-1}>
        {pending ? (response ? 'Updating results…' : 'Loading games…') :
          error ? (invalidFields.length ? 'Some catalog options in this link are invalid.' : 'The games couldn’t load.') :
          (total === 1 ? '1 game' : total + ' games')}
      </p>
      {error !== undefined && (invalidFields.length
        ? <Link className="ui-button ui-button-text" to={{ pathname: '/catalog', search: recovery.toString() }}
            onClick={focusResults}>Remove invalid options</Link>
        : <button type="button" className="ui-button ui-button-text" onClick={() => {
            resultsStatus.current?.focus()
            setAttempt(attempt + 1)
          }}>Retry</button>)}

      <div aria-busy={pending}>
        {!pending && !error && !response?.data.length && (
          outOfRange ? <p>This page has no results. <Link className="ui-button ui-button-text" to={pageUrl(1)}
            onClick={focusResults}>Go to first page</Link></p> :
            <p>No games match. Try a different search or clear the filters.</p>
        )}
        {response && response.data.length > 0 && (
          <ul className="product-grid" role="list">
            {response.data.map((product) => (
              <li key={product.id}><ProductCard product={product} /></li>
            ))}
          </ul>
        )}
      </div>

      {!pending && !error && !outOfRange && reachablePage > 1 && (
        <nav className="catalog-pagination" aria-label="Catalog pages">
          {currentPage > 1 && <Link className="ui-button" to={pageUrl(currentPage - 1)}
            onClick={focusResults} rel="prev" aria-label="Previous page"><ChevronLeft size={20} aria-hidden="true" /></Link>}
          {paginationItems(currentPage, reachablePage).map((item) => typeof item !== 'number'
            ? <span key={item} className="catalog-page-gap" aria-hidden="true">…</span>
            : item === currentPage
              ? <span key={item} className="ui-button" aria-current="page"><span className="sr-only">Page </span>{item}</span>
              : <Link key={item} className="ui-button" to={pageUrl(item)} aria-label={`Page ${item}`}
                  onClick={focusResults}>{item}</Link>)}
          {currentPage < reachablePage && <Link className="ui-button" to={pageUrl(currentPage + 1)}
            onClick={focusResults} rel="next" aria-label="Next page"><ChevronRight size={20} aria-hidden="true" /></Link>}
        </nav>
      )}
    </>
  )
}
