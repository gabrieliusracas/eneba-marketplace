import { ShoppingCart, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ProductCover } from '../products/ProductCard'
import { formatEuro } from '../products/catalogProduct'
import { useCart } from './cart'
import { useCartPreview } from './useCartPreview'

export function HeaderCart({ onOpen }: { onOpen: () => void }) {
  const { items } = useCart()
  const count = items.reduce((total, item) => total + item.quantity, 0)
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !wrapper.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismissOutside)
    return () => document.removeEventListener('pointerdown', dismissOutside)
  }, [open])

  return (
    <div className="header-cart" ref={wrapper} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={(event) => {
      if (!open || event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }}>
      <button ref={trigger} type="button" className="header-action header-cart-trigger ui-hover"
        aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} aria-expanded={open}
        aria-controls={open ? 'mini-cart' : undefined}
        onClick={() => {
          if (!open) onOpen()
          setOpen(!open)
        }}>
        <ShoppingCart aria-hidden="true" />
        {count > 0 && <span className="header-cart-count" aria-hidden="true">{count}</span>}
      </button>
      {open && <MiniCart close={() => {
        trigger.current?.focus()
        setOpen(false)
      }} focusTrigger={() => trigger.current?.focus()} />}
    </div>
  )
}

function MiniCart({ close, focusTrigger }: { close: () => void; focusTrigger: () => void }) {
  const { items, busy, setQuantity } = useCart()
  const { preview, previousLines, waiting, failed, blockedLimits, retry } = useCartPreview()
  return (
    <section id="mini-cart" className="mini-cart" aria-labelledby="mini-cart-title">
      <h2 id="mini-cart-title" className="px-4 py-3 text-lg font-extrabold">My cart</h2>
      <div className="mini-cart-body">
        {items.length === 0 ? <p className="px-4 pb-4" role="status">Your cart is empty.</p> : (
          <>
            <p className={waiting ? 'px-4 pb-2 text-sm text-navigation' : 'sr-only'} role="status">
              {waiting && 'Checking prices and availability…'}
            </p>
            {failed && (
              <div className="px-4 pb-2 text-sm">
                <p className="ui-field-error" role="status">Current prices and availability couldn’t load.</p>
                <button type="button" className="ui-button ui-button-text" onClick={retry}>Retry</button>
              </div>
            )}
            {blockedLimits && <p className="ui-field-error px-4 pb-2 text-sm">
              Open your cart to adjust quantities and see current prices.
            </p>}
            <ul className="mini-cart-lines px-4" role="list">
              {items.map(({ offer_id: id, quantity }) => {
                const line = preview?.items.find((item) => item.offer_id === id)
                const details = line ?? previousLines?.find((item) => item.offer_id === id)
                const product = details?.product
                const title = product?.name ?? `Offer #${id}`
                const label = details?.seller ? `${title} from ${details.seller.name}` : title
                return (
                  <li key={id} className="mini-cart-line p-2 wrap-anywhere">
                    <div className="product-card-cover" aria-hidden="true">
                      <ProductCover key={product?.image_url} src={product?.image_url ?? ''} />
                    </div>
                    <div>
                      {details?.seller && <p className="text-xs text-navigation">Sold by {details.seller.name}</p>}
                      <h3 className="text-sm font-extrabold">{title}</h3>
                      <p className="mt-1 text-sm text-navigation">
                        Quantity {quantity}{line?.unit_price_minor != null && ` · ${formatEuro(line.unit_price_minor)} each`}
                      </p>
                      {line?.line_total_minor != null && <p className="text-sm font-bold">{formatEuro(line.line_total_minor)}</p>}
                      {line?.status === 'unavailable' && <p className="ui-field-error text-sm">Unavailable</p>}
                      {line?.status === 'insufficient_stock' && <p className="ui-field-error text-sm">Only {line.available_quantity} in stock</p>}
                    </div>
                    <button type="button" className="ui-button ui-hover" aria-label={`Remove ${label}`}
                      aria-disabled={busy} onClick={() => {
                        if (busy) return
                        focusTrigger()
                        setQuantity(id, 0)
                      }}><Trash2 size={17} aria-hidden="true" /></button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
      <div className="mini-cart-footer px-4 pt-3 pb-4">
        {items.length > 0 && <dl className="mb-3 flex justify-between gap-2 font-extrabold">
          <dt>Total</dt>
          <dd>{preview?.total_minor == null ? '—' : formatEuro(preview.total_minor)}</dd>
        </dl>}
        <Link className="ui-button ui-button-primary w-full font-extrabold" to="/cart" onClick={close}>View cart</Link>
      </div>
    </section>
  )
}
