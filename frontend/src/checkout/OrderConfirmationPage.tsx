import { useEffect, useState } from 'react'
import { Check, CheckCircle, Copy } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ApiError, request, type Resource } from '../api/client'
import { useSession } from '../app/session'
import { CheckoutSteps } from '../cart/CheckoutSteps'
import { formatEuro } from '../products/catalogProduct'
import type { Order } from './checkout'
import { CheckoutProduct } from './CheckoutProduct'

const orderDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function OrderConfirmationPage() {
  const { id } = useParams()
  const { session } = useSession()
  return session.status === 'authenticated'
    ? <OrderConfirmation key={session.account.id + ':' + id} id={id ?? ''} />
    : null
}

function OrderConfirmation({ id }: { id: string }) {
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

  return (
    <div className="cart-page">
      <CheckoutSteps current="Get your product" />
      <h1 className="section-heading mb-4">{result?.order ? 'Order confirmed' : 'Order confirmation'}</h1>
      {!valid || result?.error === 'missing' ? <p role="alert">This order could not be found.</p>
        : result?.error === 'failed' ? <div className="cart-items grid gap-3">
          <p role="alert">The order could not load.</p>
          <button type="button" className="ui-button ui-button-secondary justify-self-start" onClick={() => {
            setResult(undefined)
            setRevision((value) => value + 1)
          }}>Retry</button>
        </div> : !result?.order ? <p role="status">Loading your order…</p> : (
          <section className="cart-items grid gap-4" aria-labelledby="digital-keys-title">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle className="text-feedback-positive" aria-hidden="true" />
              <p>Order #{result.order.id} · <time dateTime={result.order.created_at}>
                {orderDate.format(new Date(result.order.created_at))}
              </time> · {formatEuro(result.order.total_minor)}</p>
            </div>
            <h2 id="digital-keys-title" className="text-lg font-extrabold">Your digital keys</h2>
            <ul className="grid gap-3">
              {result.order.items.map(({ code, product }, index) => (
                <li key={code} className="grid min-w-0 gap-2 bg-panel p-3">
                  <CheckoutProduct product={product} />
                  <KeyCopy code={code} number={index + 1} productName={product.name} />
                </li>
              ))}
            </ul>
          </section>
        )}
      <Link className="ui-button ui-button-secondary mt-4" to="/catalog">Continue shopping</Link>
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
