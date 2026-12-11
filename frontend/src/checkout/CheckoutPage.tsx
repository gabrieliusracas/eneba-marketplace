import { useEffect, useRef, useState } from 'react'
import { CreditCard } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { ApiError } from '../api/client'
import { useSettings } from '../app/settings'
import { useSession } from '../app/session'
import { useCart } from '../cart/cart'
import { CheckoutSteps } from '../cart/CheckoutSteps'
import { useCartPreview } from '../cart/useCartPreview'
import { formatEuro } from '../products/catalogProduct'
import { attemptStorage, definitiveRejection, readAttempt, submitCheckout } from './checkout'
import { CheckoutProduct } from './CheckoutProduct'

export function CheckoutPage() {
  const { session } = useSession()
  return session.status === 'authenticated'
    ? <Checkout key={session.account.id} accountId={session.account.id} />
    : null
}

function Checkout({ accountId }: { accountId: number }) {
  const storageKey = attemptStorage(accountId)
  const [saved, setSaved] = useState(() => {
    try {
      return { attempt: readAttempt(storageKey), failed: false }
    } catch {
      return { attempt: null, failed: true }
    }
  })
  const { items, prices, busy, acceptPrice, recordPurchase, finishPurchase } = useCart()
  const { refresh } = useSettings()
  const { preview, waiting, failed, blockedLimits, retry } = useCartPreview(true)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const inFlight = useRef<AbortController | null>(null)
  const mounted = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      inFlight.current?.abort()
    }
  }, [])

  const changed = preview?.items.filter((line) => line.unit_price_minor != null &&
    prices.has(line.offer_id) && prices.get(line.offer_id) !== line.unit_price_minor) ?? []
  const ready = preview?.can_checkout && preview.total_minor != null && changed.length === 0

  async function purchase() {
    if (inFlight.current || saved.failed || (!saved.attempt && (!ready || busy))) return
    const recovering = saved.attempt !== null
    let attempt = saved.attempt
    if (!attempt && preview) {
      const confirmed = preview.items.flatMap(({ offer_id, quantity, unit_price_minor }) =>
        unit_price_minor == null ? [] : [{ offer_id, quantity, expected_unit_price_minor: unit_price_minor }])
      if (confirmed.length !== items.length || !confirmed.length) return
      try {
        attempt = { key: crypto.randomUUID(), items: confirmed }
        recordPurchase(accountId, attempt.key, attempt.items)
        sessionStorage.setItem(storageKey, JSON.stringify(attempt))
      } catch {
        setMessage('Checkout could not save this attempt. Enable browser storage and try again.')
        return
      }
      setSaved({ attempt, failed: false })
    }
    if (!attempt) return

    const controller = new AbortController()
    inFlight.current = controller
    setPending(true)
    setMessage('')
    let dispatched = false
    try {
      const orderId = await submitCheckout(accountId, attempt, controller.signal, () => { dispatched = true })
      if (!mounted.current) return
      finishPurchase(accountId, attempt.key, true)
      sessionStorage.removeItem(storageKey)
      void navigate('/orders/' + orderId, { replace: true, state: { confirmedBy: accountId } })
    } catch (error) {
      if (!mounted.current) return
      if ((!recovering && !dispatched) || definitiveRejection(error, recovering)) {
        try {
          finishPurchase(accountId, attempt.key, false)
          sessionStorage.removeItem(storageKey)
        } catch {
          setMessage('The saved checkout could not be cleared. Enable browser session storage and retry.')
          return
        }
        setSaved({ attempt: null, failed: false })
        const code = error instanceof ApiError ? error.problem.code : undefined
        if (code === 'cart_changed') {
          for (const item of attempt.items) acceptPrice(item.offer_id, item.expected_unit_price_minor)
          setMessage('Prices or stock changed. Review the refreshed cart before paying again.')
        } else {
          setMessage(dispatched && error instanceof ApiError
            ? error.message
            : 'Checkout could not start. Check your connection and try again.')
        }
        if ((error instanceof ApiError && error.status === 422) || code === 'total_limit_exceeded') refresh()
        retry()
      } else {
        setMessage('We could not confirm the purchase. Retry this attempt to recover its result.')
      }
    } finally {
      inFlight.current = null
      if (mounted.current) setPending(false)
    }
  }

  return (
    <div className="cart-page">
      <CheckoutSteps current="Payment" />
      <h1 className="section-heading mb-4">Checkout</h1>
      {message && <p className="ui-field-error mb-4" role="alert">{message}</p>}
      {saved.failed ? (
        <section className="cart-items grid gap-3">
          <p role="alert">Your saved checkout could not be verified. Checkout is paused in this tab and your saved attempt is still there.</p>
          <p>Check your order history for a matching order. If you find one, open it to retrieve your keys. If you’re unsure whether the purchase completed, keep this tab open and avoid placing the same order again.</p>
          <Link className="ui-button ui-button-secondary justify-self-start" to="/orders">View order history</Link>
        </section>
      ) : saved.attempt ? (
          <section className="cart-items grid gap-3">
            <h2 className="text-lg font-bold">{pending ? 'Processing purchase' : 'Resume checkout'}</h2>
            <p>{pending
              ? 'Please wait while we confirm your purchase.'
              : 'Retry the saved purchase with its original items and prices.'}</p>
            <button type="button" className="ui-button ui-button-primary justify-self-start font-bold"
              disabled={pending} onClick={() => void purchase()}>
              {pending ? 'Processing…' : 'Retry original purchase'}
            </button>
          </section>
        ) : !items.length ? (
          <div className="cart-items grid gap-3">
            <p>Your cart is empty.</p>
            <Link className="ui-button ui-button-primary justify-self-start" to="/catalog">Browse games</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="cart-items grid gap-3" aria-labelledby="payment-title">
              <h2 id="payment-title" className="text-lg font-extrabold">Payment method</h2>
              <div className="flex items-start gap-3 bg-panel p-4">
                <CreditCard className="shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="font-bold">Simulated payment</h3>
                  <p className="text-sm text-navigation">No payment details are required. Your digital keys appear after confirmation.</p>
                </div>
              </div>
            </section>
            <aside className="cart-summary grid gap-3" aria-labelledby="checkout-summary">
              <h2 id="checkout-summary" className="text-lg font-extrabold">Order summary</h2>
              {waiting && <p role="status">Checking prices and availability…</p>}
              {failed && <>
                <p role="alert">Current prices and availability could not load.</p>
                <button className="ui-button ui-button-secondary" type="button" onClick={retry}>Retry preview</button>
              </>}
              {blockedLimits && <p role="alert">Reduce your cart to {blockedLimits.max_offers} offers and {blockedLimits.max_keys_per_offer} keys per offer.</p>}
              {preview && <ul className="grid gap-3 wrap-anywhere">
                {preview.items.map((line) => (
                  <li key={line.offer_id} className="bg-panel p-3">
                    <CheckoutProduct product={line.product} fallback={`Offer #${line.offer_id}`}>
                      {line.seller && <p className="text-sm text-navigation">Sold by {line.seller.name}</p>}
                      <p className="text-sm">Quantity {line.quantity}{line.unit_price_minor != null && ` · ${formatEuro(line.unit_price_minor)} each`}</p>
                      {line.line_total_minor != null && <p className="text-sm font-bold">Line total {formatEuro(line.line_total_minor)}</p>}
                    </CheckoutProduct>
                    {line.status === 'unavailable' && <p className="ui-field-error">Unavailable. Remove this offer in your cart.</p>}
                    {line.status === 'insufficient_stock' && <p className="ui-field-error">Only {line.available_quantity} in stock. Adjust the quantity in your cart.</p>}
                    {changed.includes(line) && <p className="ui-field-error">Price changed from {formatEuro(prices.get(line.offer_id)!)} to {formatEuro(line.unit_price_minor!)}.</p>}
                  </li>
                ))}
              </ul>}
              {preview?.checkout_blocked_reason === 'total_limit_exceeded' &&
                <p className="ui-field-error">Reduce your cart to the {formatEuro(preview.max_total_minor)} order limit.</p>}
              <dl className="flex flex-wrap items-baseline justify-between gap-2 border-t border-card-border pt-3 font-bold">
                <dt>Total</dt>
                <dd className="text-3xl">{preview?.total_minor == null ? '—' : formatEuro(preview.total_minor)}</dd>
              </dl>
              {changed.length > 0 && <button className="ui-button ui-button-secondary font-bold" type="button"
                onClick={() => changed.forEach((line) => acceptPrice(line.offer_id, line.unit_price_minor!))}>
                Accept updated prices
              </button>}
              <button type="button" className="ui-button ui-button-primary font-bold disabled:opacity-55"
                disabled={!ready || pending || busy} onClick={() => void purchase()}>Confirm and pay</button>
              <Link className="ui-button ui-button-text" to="/cart">Back to cart</Link>
            </aside>
          </div>
        )}
    </div>
  )
}
