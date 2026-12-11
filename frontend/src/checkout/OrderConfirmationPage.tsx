import { useEffect, useState } from 'react'
import { Check, CheckCircle, Copy } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError, request, type Resource } from '../api/client'
import { useSession } from '../app/session'
import { usePageTitle } from '../app/usePageTitle'
import { CheckoutSteps } from '../cart/CheckoutSteps'
import type { Order } from './checkout'
import { CheckoutProduct } from './CheckoutProduct'
import { formatOrderAmount, orderDate } from './orderDisplay'

export function OrderConfirmationPage() {
  const { id } = useParams()
  const { session } = useSession()
  const { state } = useLocation()
  const confirmed = session.status === 'authenticated' && state?.confirmedBy === session.account.id
  usePageTitle(confirmed ? 'Order confirmation' : 'Order details')
  return session.status === 'authenticated'
    ? <OrderConfirmation key={session.account.id + ':' + id} id={id ?? ''}
        confirmed={confirmed} />
    : null
}

function OrderConfirmation({ id, confirmed }: { id: string; confirmed: boolean }) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<{ order?: Order; error?: 'missing' | 'failed' }>()
  const valid = /^[1-9][0-9]*$/.test(id)

  useEffect(() => {
    if (!valid) return
    const controller = new AbortController()
    request<Resource<Order>>('/api/orders/' + id, { signal: controller.signal, cache: 'no-store' })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ order: data })
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ error: error instanceof ApiError && error.status === 404 ? 'missing' : 'failed' })
        }
      })
    return () => controller.abort()
  }, [id, valid, revision])

  const order = result?.order

  return (
    <div className="cart-page">
      {confirmed && <CheckoutSteps current="Get your product" />}
      <h1 className="section-heading mb-4">
        {confirmed ? (order ? 'Order confirmed' : 'Order confirmation') : 'Order details'}
      </h1>
      {!valid || result?.error === 'missing' ? <p role="alert">This order could not be found.</p>
        : result?.error === 'failed' ? <div className="cart-items grid gap-3">
          <p role="alert">The order could not load.</p>
          <button type="button" className="ui-button ui-button-secondary justify-self-start" onClick={() => {
            setResult(undefined)
            setRevision((value) => value + 1)
          }}>Retry</button>
        </div> : !order ? <p role="status">Loading your order…</p> : (
          <section className="cart-items grid gap-4" aria-labelledby="digital-keys-title">
            <div className="flex flex-wrap items-center gap-2">
              {confirmed && <CheckCircle className="text-feedback-positive" aria-hidden="true" />}
              <p>Order #{order.id} · <time dateTime={order.created_at}>
                {orderDate.format(new Date(order.created_at))}
              </time> · {formatOrderAmount(order.total_minor, order.currency_code)}</p>
            </div>
            <h2 id="digital-keys-title" className="text-lg font-extrabold">Your digital keys</h2>
            <ul className="grid gap-3">
              {order.items.map(({ code, product, unit_price_minor }, index) => (
                <li key={code} className="grid min-w-0 gap-2 bg-panel p-3">
                  <CheckoutProduct product={product}>
                    <p className="text-sm">Paid {formatOrderAmount(unit_price_minor, order.currency_code)}</p>
                  </CheckoutProduct>
                  <KeyCopy code={code} number={index + 1} productName={product.name} />
                </li>
              ))}
            </ul>
          </section>
        )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Link className="ui-button ui-button-secondary" to="/orders">
          {confirmed ? 'Order history' : 'Back to order history'}
        </Link>
        {confirmed && <Link className="ui-button ui-button-secondary" to="/catalog">Continue shopping</Link>}
      </div>
    </div>
  )
}

function KeyCopy({ code, number, productName }: { code: string; number: number; productName: string }) {
  const [feedback, setFeedback] = useState<{ status: 'copied' | 'failed' }>()
  const copied = feedback?.status === 'copied'
  const failed = feedback?.status === 'failed'

  useEffect(() => {
    if (feedback?.status !== 'copied') return
    const timer = window.setTimeout(() => setFeedback(undefined), 2000)
    return () => window.clearTimeout(timer)
  }, [feedback])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setFeedback({ status: 'copied' })
    } catch {
      setFeedback({ status: 'failed' })
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <code className="wrap-anywhere select-all">{code}</code>
        <button className="ui-button ui-button-secondary min-w-28 gap-2" type="button"
          aria-label={copied ? `Copied! Copy key ${number} for ${productName}` : `Copy key ${number} for ${productName}`}
          onClick={() => void copy()}>
          {copied
            ? <><Check className="text-feedback-positive" size={16} aria-hidden="true" /> Copied!</>
            : <><Copy size={16} aria-hidden="true" /> Copy key</>}
        </button>
      </div>
      <p role="status" className={failed ? 'text-sm ui-field-error' : 'sr-only'}>
        {copied && `Key ${number} copied.`}
        {failed && `Key ${number} could not be copied. Select and copy the code manually.`}
      </p>
    </>
  )
}
