import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { useSettings } from '../app/settings'
import { ProductCover } from '../products/ProductCard'
import { formatEuro, platformLabels, regionLabels } from '../products/catalogProduct'
import { previewCart, useCart, type CartItem, type CartPreview } from './cart'

export function CartPage() {
  const { items, busy, prices, setQuantity, rememberPrices, acceptPrice } = useCart()
  const { settings, pending: settingsPending, refresh } = useSettings()
  const heading = useRef<HTMLHeadingElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [read, setRead] = useState<{
    items: CartItem[]
    attempt: number
    data?: CartPreview
    failed?: boolean
  }>()
  const maxQuantity = settings?.cart.max_keys_per_offer
  const overLimit = settings && (items.length > settings.cart.max_offers ||
    items.some(({ quantity }) => quantity > settings.cart.max_keys_per_offer))
  const canPreview = items.length > 0 && !!settings && !overLimit

  useEffect(() => {
    if (!canPreview) return
    const controller = new AbortController()
    previewCart(items, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return
      rememberPrices(data.items)
      setRead({ items, attempt, data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 422) refresh()
      setRead((previous) => ({ items, attempt, failed: true, data: previous?.data }))
    })
    return () => controller.abort()
  }, [items, attempt, canPreview, rememberPrices, refresh])

  const current = read?.items === items && read.attempt === attempt
  const failed = current && read.failed
  const preview = current && !failed && canPreview ? read.data : undefined
  const waiting = (canPreview && !current) || (!settings && settingsPending)
  const total = preview?.total_minor

  return (
    <>
      <h1 className="section-heading" tabIndex={-1} ref={heading}>Cart</h1>
      {items.length === 0 ? (
        <div className="grid justify-items-center gap-3 py-12 text-center">
          <ShoppingCart size={36} aria-hidden="true" />
          <h2 className="text-2xl font-bold">Your cart is empty</h2>
          <Link className="ui-button ui-button-primary px-4 font-bold" to="/catalog">Browse games</Link>
        </div>
      ) : (
        <>
          <p role="status" className={waiting ? 'mb-3 text-sm text-navigation' : 'sr-only'}>
            {waiting && 'Checking prices and availability…'}
          </p>
          {(!settings && !settingsPending || failed) && (
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <p role="status" className="ui-field-error">Current prices and availability couldn’t load.</p>
              <button type="button" className="ui-button ui-button-secondary"
                onClick={() => settings ? setAttempt((value) => value + 1) : refresh()}>Retry</button>
            </div>
          )}
          {overLimit && (
            <p role="status" className="ui-field-error mb-3">
              Reduce your cart to {settings.cart.max_offers} offers and {settings.cart.max_keys_per_offer} keys per offer to see current prices.
            </p>
          )}
          <div className="cart-layout">
            <ul className="grid min-w-0 gap-3" role="list">
              {items.map(({ offer_id: id, quantity }) => {
                const line = preview?.items.find((item) => item.offer_id === id)
                const details = (line ?? read?.data?.items.find((item) => item.offer_id === id))
                const product = details?.product
                const title = product?.name ?? `Offer #${id}`
                const label = details?.seller ? `${title} from ${details.seller.name}` : title
                const unitPrice = line?.unit_price_minor
                const previousPrice = prices.get(id)
                const changed = unitPrice != null && previousPrice !== undefined && unitPrice !== previousPrice
                const canIncrease = !busy && line?.status === 'available' &&
                  quantity < Math.min(maxQuantity ?? 0, line.available_quantity)
                return (
                  <li key={id} className="cart-line bg-panel p-4 wrap-anywhere">
                    <div className="product-card-cover" aria-hidden="true">
                      <ProductCover key={product?.image_url} src={product?.image_url ?? ''} />
                    </div>
                    <div>
                      <h2 className="font-bold">
                        {product
                          ? <Link className="hover:underline" to={'/products/' + encodeURIComponent(product.slug)}>{title}</Link>
                          : title}
                      </h2>
                      {product && <p className="text-sm text-navigation">{platformLabels[product.platform]} · {regionLabels[product.region]}</p>}
                      {details?.seller && <p className="text-sm text-navigation">Sold by {details.seller.name}</p>}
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
                          heading.current?.focus()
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
            <aside className="bg-panel p-5" aria-labelledby="cart-summary">
              <h2 id="cart-summary" className="mb-4 text-xl font-bold">Order summary</h2>
              <dl className="flex flex-wrap justify-between gap-2 font-bold">
                <dt>Total</dt>
                <dd>{total == null ? '—' : formatEuro(total)}</dd>
              </dl>
              {preview?.checkout_blocked_reason === 'total_limit_exceeded' && (
                <p className="ui-field-error mt-3 text-sm">Reduce your cart to the {formatEuro(preview.max_total_minor)} order limit.</p>
              )}
              {preview?.checkout_blocked_reason === 'cart_changed' && (
                <p className="mt-3 text-sm text-navigation">Adjust the affected offers to calculate your total.</p>
              )}
              <Link className="ui-button ui-button-secondary mt-4 w-full font-bold" to="/catalog">Continue shopping</Link>
            </aside>
          </div>
        </>
      )}
    </>
  )
}
