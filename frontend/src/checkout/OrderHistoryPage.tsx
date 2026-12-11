import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError, request, type Resource } from '../api/client'
import { useSession } from '../app/session'
import { useSettings } from '../app/settings'
import type { Order } from './checkout'
import { formatOrderAmount, orderDate } from './orderDisplay'

type OrderSummary = Omit<Order, 'items'> & { items_count: number }
type OrderHistory = Resource<OrderSummary[]> & {
  meta: { current_page: number; last_page: number }
}

export function OrderHistoryPage() {
  const { session } = useSession()
  const [params] = useSearchParams()
  const query = new URLSearchParams()
  for (const field of ['page', 'per_page']) {
    const value = params.get(field)
    if (value !== null) query.set(field, value)
  }
  const search = query.toString()

  return session.status === 'authenticated'
    ? <OrderHistoryList key={session.account.id} search={search} />
    : null
}

function OrderHistoryList({ search }: { search: string }) {
  const { settings, refresh } = useSettings()
  const resultsStatus = useRef<HTMLParagraphElement>(null)
  const [revision, setRevision] = useState(0)
  const [read, setRead] = useState<{
    search: string
    revision: number
    result: { response: OrderHistory } | { error: 'invalid' | 'failed' }
  }>()

  useEffect(() => {
    const controller = new AbortController()
    request<OrderHistory>(search ? '/api/orders?' + search : '/api/orders', {
      signal: controller.signal, cache: 'no-store',
    }).then((response) => {
      if (!controller.signal.aborted) setRead({ search, revision, result: { response } })
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return
      const invalid = failure instanceof ApiError && failure.status === 422
      if (invalid) refresh()
      setRead({ search, revision, result: { error: invalid ? 'invalid' : 'failed' } })
    })
    return () => controller.abort()
  }, [search, revision, refresh])

  const result = read?.search === search && read.revision === revision ? read.result : undefined
  const response = result && 'response' in result ? result.response : undefined
  const error = result && 'error' in result ? result.error : undefined
  const current = response?.meta.current_page ?? 1
  const last = response?.meta.last_page ?? 1
  const reachable = Math.min(last, settings?.order_history.max_page ?? last)

  function pageUrl(page: number) {
    const next = new URLSearchParams(search)
    if (page === 1) next.delete('page')
    else next.set('page', String(page))
    return { pathname: '/orders', search: next.toString() }
  }

  function focusResults(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      resultsStatus.current?.focus()
    }
  }

  const status = !result ? 'Loading your orders…'
    : error === 'invalid' ? 'This link has invalid pagination options.'
    : error === 'failed' ? 'Your orders could not load.'
    : current > last ? 'There are no orders on this page.'
    : !response?.data.length ? 'You haven’t placed any orders yet.'
    : reachable > 1 ? `Showing orders on page ${current} of ${reachable}.`
    : response.data.length === 1 ? '1 order' : `${response.data.length} orders`

  return (
    <div className="cart-page">
      <h1 className="section-heading mb-4">Order history</h1>
      <section className="cart-items grid gap-4" aria-label="Purchases">
        <p role={error ? 'alert' : 'status'} ref={resultsStatus} tabIndex={-1}
          className="scroll-mt-20 text-sm text-navigation">
          {status}
        </p>
        {error === 'invalid' && <>
          <Link className="ui-button ui-button-secondary justify-self-start" to="/orders"
            onClick={focusResults}>Go to first page</Link>
        </>}
        {error === 'failed' && <>
          <button type="button" className="ui-button ui-button-secondary justify-self-start" onClick={() => {
            resultsStatus.current?.focus()
            setRevision((value) => value + 1)
          }}>Retry</button>
        </>}
        {response && (current > last ? <>
          <Link className="ui-button ui-button-secondary justify-self-start" to={pageUrl(1)}
            onClick={focusResults}>Go to first page</Link>
        </> : response.data.length === 0 ? <>
          <Link className="ui-button ui-button-secondary justify-self-start" to="/catalog">Browse games</Link>
        </> : (
          <ul className="grid gap-3" role="list">
            {response.data.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-panel p-4">
                <div className="grid gap-1">
                  <h2 className="font-extrabold">Order #{order.id}</h2>
                  <p className="text-sm">
                    <time dateTime={order.created_at}>{orderDate.format(new Date(order.created_at))}</time>
                    {' · '}{order.items_count} {order.items_count === 1 ? 'item' : 'items'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <p className="font-extrabold">{formatOrderAmount(order.total_minor, order.currency_code)}</p>
                  <Link className="ui-button ui-button-secondary min-h-11" to={'/orders/' + order.id}
                    aria-label={'View order #' + order.id}>View order</Link>
                </div>
              </li>
            ))}
          </ul>
        ))}
        {response && current <= reachable && reachable > 1 && (
          <nav className="flex flex-wrap items-center gap-3" aria-label="Order history pages">
            {current > 1 && <Link className="ui-button ui-button-secondary min-h-11" rel="prev"
              to={pageUrl(current - 1)} onClick={focusResults}>Previous</Link>}
            <span aria-current="page">Page {current} of {reachable}</span>
            {current < reachable && <Link className="ui-button ui-button-secondary min-h-11" rel="next"
              to={pageUrl(current + 1)} onClick={focusResults}>Next</Link>}
          </nav>
        )}
      </section>
    </div>
  )
}
