import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { useSession } from '../app/session'
import { attemptStorage, readAttempt } from '../checkout/checkout'
import { ProductCover } from '../products/ProductCard'
import { formatEuro, platformLabels, regionLabels } from '../products/catalogProduct'
import { useCart } from './cart'
import { useCartPreview } from './useCartPreview'
import { CheckoutSteps } from './CheckoutSteps'

export function CartPage() {
  const { session } = useSession()
  const { items, busy, prices, setQuantity, acceptPrice } = useCart()
  const { preview, previousLines, waiting, failed, blockedLimits, maxQuantity, retry } = useCartPreview(true)
  const heading = useRef<HTMLHeadingElement>(null)
  const total = preview?.total_minor
  const itemCount = items.reduce((count, item) => count + item.quantity, 0)
  let canResume = false
  if (!items.length && session.status === 'authenticated') {
    try {
      canResume = readAttempt(attemptStorage(session.account.id)) !== null
    } catch {
      canResume = true
    }
  }

  return (
    <div className="cart-page">
      <CheckoutSteps current="Cart" />
      {items.length === 0 ? (
        <div className="grid justify-items-center gap-3 py-12 text-center">
          <ShoppingCart size={36} aria-hidden="true" />
          <h1 className="text-2xl font-bold" tabIndex={-1} ref={heading}>Your cart is empty</h1>
          {canResume && <Link className="ui-button ui-button-primary px-4 font-bold" to="/checkout">Resume checkout</Link>}
          <Link className={`ui-button ${canResume ? 'ui-button-secondary' : 'ui-button-primary'} px-4 font-bold`} to="/catalog">Browse games</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-labelledby="cart-heading">
            <h1 id="cart-heading" className="mb-4 text-lg font-extrabold" tabIndex={-1} ref={heading}>My cart</h1>
            <p role="status" className={waiting ? 'mb-3 text-sm text-navigation' : 'sr-only'}>
              {waiting && 'Checking prices and availability…'}
            </p>
            {failed && (
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <p role="status" className="ui-field-error">Current prices and availability couldn’t load.</p>
                <button type="button" className="ui-button ui-button-secondary"
                  onClick={retry}>Retry</button>
              </div>
            )}
            {blockedLimits && (
              <p role="status" className="ui-field-error mb-3">
                Reduce your cart to {blockedLimits.max_offers} offers and {blockedLimits.max_keys_per_offer} keys per offer to see current prices.
              </p>
            )}
            <ul className="grid min-w-0 gap-3" role="list">
              {items.map(({ offer_id: id, quantity }) => {
                const line = preview?.items.find((item) => item.offer_id === id)
                const details = line ?? previousLines?.find((item) => item.offer_id === id)
                const product = details?.product
                const title = product?.name ?? `Offer #${id}`
                const label = details?.seller ? `${title} from ${details.seller.name}` : title
                const unitPrice = line?.unit_price_minor
                const previousPrice = prices.get(id)
                const changed = unitPrice != null && previousPrice !== undefined && unitPrice !== previousPrice
                const canIncrease = !busy && line?.status === 'available' &&
                  quantity < Math.min(maxQuantity ?? 0, line.available_quantity)
                return (
                  <li key={id} className="cart-line wrap-anywhere">
                    <div className="product-card-cover" aria-hidden="true">
                      <ProductCover key={product?.image_url} src={product?.image_url ?? ''} />
                    </div>
                    <div>
                      {details?.seller && <p className="mb-1 text-xs text-navigation">Sold by {details.seller.name}</p>}
                      <h2 className="font-bold">
                        {product
                          ? <Link className="hover:underline" to={'/products/' + encodeURIComponent(product.slug)}>{title}</Link>
                          : title}
                      </h2>
                      {product && <p className="text-sm text-navigation">{platformLabels[product.platform]} · {regionLabels[product.region]}</p>}
                      {unitPrice != null && <p className="mt-1 text-sm">{formatEuro(unitPrice)} each</p>}
                      {line?.status === 'unavailable' && <p className="ui-field-error mt-1 text-sm">This offer is unavailable. Remove it from your cart.</p>}
                      {line?.status === 'insufficient_stock' && (
                        <p className="ui-field-error mt-1 text-sm">Only {line.available_quantity} in stock. Reduce the quantity.</p>
                      )}
                      {changed && (
                        <div className="mt-2 text-sm">
                          <p className="ui-field-error" role="status">Unit price changed from {formatEuro(previousPrice)} to {formatEuro(unitPrice)}.</p>
                          <button type="button" className="ui-button ui-button-text" onClick={(event) => {
                            event.currentTarget.closest('li')?.querySelector<HTMLButtonElement>('[data-remove]')?.focus()
                            acceptPrice(id, unitPrice)
                          }}>Accept current price<span className="sr-only"> for {label}</span></button>
                        </div>
                      )}
                    </div>
                    <div className="cart-line-actions">
                      <div role="group" aria-label={`Quantity for ${label}`} className="cart-quantity">
                        <button type="button" className="ui-button ui-hover" aria-label={`Decrease quantity for ${label}`}
                          aria-disabled={busy || quantity <= 1} onClick={() => {
                            if (!busy && quantity > 1) setQuantity(id, quantity - 1)
                          }}><Minus size={16} aria-hidden="true" /></button>
                        <span className="min-w-6 text-center" aria-live="polite">{quantity}</span>
                        <button type="button" className="ui-button ui-hover" aria-label={`Increase quantity for ${label}`}
                          aria-disabled={!canIncrease} onClick={() => {
                            if (canIncrease) setQuantity(id, quantity + 1)
                          }}><Plus size={16} aria-hidden="true" /></button>
                      </div>
                      <button type="button" className="ui-button ui-hover" aria-label={`Remove ${label}`}
                        data-remove aria-disabled={busy} onClick={() => {
                          if (busy) return
                          // Keep focus on the heading even when removing the final line.
                          if (items.length > 1) heading.current?.focus()
                          else requestAnimationFrame(() => heading.current?.focus())
                          setQuantity(id, 0)
                        }}><Trash2 size={18} aria-hidden="true" /></button>
                      {line?.line_total_minor != null && (
                        <strong className="cart-line-total">{formatEuro(line.line_total_minor)}</strong>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
          <aside className="cart-summary" aria-labelledby="cart-summary">
            <h2 id="cart-summary" className="mb-4 text-lg font-extrabold">Order summary</h2>
            <p className="mb-4 text-sm text-navigation">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
            <dl className="flex flex-wrap items-baseline justify-between gap-2 border-t border-card-border pt-3 font-bold">
              <dt>Total</dt>
              <dd className="text-3xl font-extrabold">{total == null ? '—' : formatEuro(total)}</dd>
            </dl>
            {preview?.checkout_blocked_reason === 'total_limit_exceeded' && (
              <p className="ui-field-error mt-3 text-sm">Reduce your cart to the {formatEuro(preview.max_total_minor)} order limit.</p>
            )}
            {preview?.checkout_blocked_reason === 'cart_changed' && (
              <p className="mt-3 text-sm text-navigation">Adjust the affected offers to calculate your total.</p>
            )}
            <Link className="ui-button ui-button-primary mt-4 w-full font-bold" to="/checkout">Proceed to checkout</Link>
            <Link className="ui-button ui-button-secondary mt-2 w-full font-bold" to="/catalog">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  )
}
