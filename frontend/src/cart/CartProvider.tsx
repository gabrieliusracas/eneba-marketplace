import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { useSettings } from '../app/settings'
import { formatEuro } from '../products/catalogProduct'
import { CartContext, cartStorageKey, previewCart, readCart, type CartLine } from './cart'
import { CartConfirmation } from './CartConfirmation'
import './cart.css'

export function CartProvider({ children }: { children: ReactNode }) {
  const { settings, refresh } = useSettings()
  const [items, setItems] = useState(readCart)
  const [prices, setPrices] = useState(new Map<number, number>())
  const [busy, setBusy] = useState(false)
  const adding = useRef(false)
  const [notice, setNotice] = useState<{ message: string; success?: boolean }>()

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(items))
    } catch {
      // The cart remains usable in memory if browser storage is blocked.
    }
  }, [items])

  const rememberPrices = useCallback((lines: CartLine[]) => {
    setPrices((current) => {
      const updated = new Map(current)
      for (const line of lines) {
        if (line.unit_price_minor !== null && !updated.has(line.offer_id)) {
          updated.set(line.offer_id, line.unit_price_minor)
        }
      }
      return updated.size === current.size ? current : updated
    })
  }, [])

  function acceptPrice(offerId: number, price: number) {
    setPrices((current) => new Map(current).set(offerId, price))
  }

  function setQuantity(offerId: number, quantity: number) {
    if (adding.current || !Number.isSafeInteger(quantity) || quantity < 0) return
    setItems((current) => {
      const existing = current.find((item) => item.offer_id === offerId)
      if (!existing || quantity === existing.quantity) return current
      if (quantity === 0) return current.filter((item) => item !== existing)

      const next = current.map((item) => item === existing ? { ...item, quantity } : item)
      if (quantity > existing.quantity && (
        !settings || next.length > settings.cart.max_offers ||
        next.some((item) => item.quantity > settings.cart.max_keys_per_offer)
      )) return current

      return next
    })
    if (quantity === 0) {
      setPrices((current) => {
        const updated = new Map(current)
        updated.delete(offerId)
        return updated
      })
    }
  }

  async function add(name: string, shownPrice: number, resolveOffer: () => Promise<number | undefined>) {
    if (adding.current) return
    if (!settings) {
      refresh()
      setNotice({ message: 'Cart limits are loading. Try again in a moment.' })
      return
    }

    adding.current = true
    setBusy(true)
    setNotice(undefined)
    try {
      const offerId = await resolveOffer()
      if (offerId === undefined) {
        setNotice({ message: `${name} is currently unavailable.` })
        return
      }

      const existing = items.find((item) => item.offer_id === offerId)
      const quantity = (existing?.quantity ?? 0) + 1
      const next = existing
        ? items.map((item) => item === existing ? { ...item, quantity } : item)
        : [...items, { offer_id: offerId, quantity }]

      if (next.length > settings.cart.max_offers) {
        setNotice({ message: `Your cart can hold up to ${settings.cart.max_offers} different offers.` })
        return
      }
      if (next.some((item) => item.quantity > settings.cart.max_keys_per_offer)) {
        setNotice({ message: `Your cart can hold up to ${settings.cart.max_keys_per_offer} keys per offer.` })
        return
      }

      const { data } = await previewCart(next)
      const line = data.items.find((item) => item.offer_id === offerId)
      if (!line || line.status === 'unavailable' || line.unit_price_minor === null) {
        setNotice({ message: `${name} is currently unavailable.` })
        return
      }
      if (line.status === 'insufficient_stock') {
        setNotice({ message: `Only ${line.available_quantity} in stock for ${name} from this seller.` })
        return
      }
      if (data.checkout_blocked_reason === 'total_limit_exceeded') {
        setNotice({ message: `Adding ${name} would exceed the ${formatEuro(data.max_total_minor)} order limit.` })
        return
      }

      // The cart page may have established a baseline while the add was pending.
      setPrices((current) => current.has(offerId) ? current : new Map(current).set(offerId, shownPrice))
      setItems(next)
      const priceChange = line.unit_price_minor === shownPrice
        ? ''
        : ` The current unit price is ${formatEuro(line.unit_price_minor)}. Review it in your cart.`
      setNotice({ message: `${name}.${priceChange}`, success: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) refresh()
      setNotice({ message: error instanceof ApiError && error.status === 404
        ? `${name} is currently unavailable.`
        : `Couldn’t add ${name} to your cart. Try again.` })
    } finally {
      adding.current = false
      setBusy(false)
    }
  }

  return (
    <CartContext.Provider value={{ items, prices, busy, add, setQuantity, rememberPrices, acceptPrice }}>
      {children}
      {notice?.success && <CartConfirmation message={notice.message}
        count={items.reduce((count, item) => count + item.quantity, 0)} dismiss={() => setNotice(undefined)} />}
      <div className={notice && !notice.success ? 'cart-notice' : 'sr-only'}>
        <p role="status">{notice?.success ? undefined : notice?.message}</p>
        {notice && !notice.success && <button type="button" className="ui-button ui-hover" aria-label="Dismiss cart message"
          onClick={() => setNotice(undefined)}><X size={20} aria-hidden="true" /></button>}
      </div>
    </CartContext.Provider>
  )
}
