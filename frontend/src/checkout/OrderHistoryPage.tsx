import { useEffect, useState } from 'react'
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
    ? <OrderHistoryList key={session.account.id + ':' + search} search={search} />
    : null
}

function OrderHistoryList({ search }: { search: string }) {
  const { settings, refresh } = useSettings()
  const [revision, setRevision] = useState(0)
  const [read, setRead] = useState<{ response: OrderHistory } | { error: 'invalid' | 'failed' }>()

  useEffect(() => {
    const controller = new AbortController()
    request<OrderHistory>(search ? '/api/orders?' + search : '/api/orders', {
      signal: controller.signal, cache: 'no-store',
    }).then((response) => {
      if (!controller.signal.aborted) setRead({ response })
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return
      const invalid = failure instanceof ApiError && failure.status === 422
      if (invalid) refresh()
      setRead({ error: invalid ? 'invalid' : 'failed' })
    })
    return () => controller.abort()
  }, [search, revision, refresh])

  const response = read && 'response' in read ? read.response : undefined
  const error = read && 'error' in read ? read.error : undefined
  const current = response?.meta.current_page ?? 1
  const last = response?.meta.last_page ?? 1
  const reachable = Math.min(last, settings?.order_history.max_page ?? last)

  function pageUrl(page: number) {
    const next = new URLSearchParams(search)
    if (page === 1) next.delete('page')
    else next.set('page', String(page))
    return { pathname: '/orders', search: next.toString() }
  }

  return (
    <div className="cart-page">
      <h1 className="section-heading mb-4">Order history</h1>
      <section className="cart-items grid gap-4" aria-label="Purchases">
        {!read && <p role="status">Loading your orders…</p>}
        {error === 'invalid' && <>
          <p role="alert">This link has invalid pagination options.</p>
          <Link className="ui-button ui-button-secondary justify-self-start" to="/orders">Go to first page</Link>
        </>}
        {error === 'failed' && <>
          <p role="alert">Your orders could not load.</p>
          <button type="button" className="ui-button ui-button-secondary justify-self-start" onClick={() => {
            setRead(undefined)
            setRevision((value) => value + 1)
          }}>Retry</button>
        </>}
        {response && (current > last ? <>
          <p>There are no orders on this page.</p>
          <Link className="ui-button ui-button-secondary justify-self-start" to={pageUrl(1)}>Go to first page</Link>
        </> : response.data.length === 0 ? <>
          <p>You haven’t placed any orders yet.</p>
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
              to={pageUrl(current - 1)}>Previous</Link>}
            <span aria-current="page">Page {current} of {reachable}</span>
            {current < reachable && <Link className="ui-button ui-button-secondary min-h-11" rel="next"
              to={pageUrl(current + 1)}>Next</Link>}
          </nav>
        )}
      </section>
    </div>
  )
}
