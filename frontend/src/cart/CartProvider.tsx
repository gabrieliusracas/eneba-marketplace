import { X } from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { useSettings } from '../app/settings'
import { formatEuro } from '../products/catalogProduct'
import { CartContext, cartStorageKey, previewCart, readCart, type CartLine } from './cart'
import { CartConfirmation } from './CartConfirmation'
import './cart.css'

export function CartProvider({ children }: { children: ReactNode }) {
  const { settings, refresh } = useSettings()
  const [cart, setCart] = useState(readCart)
  const currentCart = useRef(cart)
  const { items } = cart
  const [prices, setPrices] = useState(new Map<number, number>())
  const [busy, setBusy] = useState(false)
  const adding = useRef(false)
  const [notice, setNotice] = useState<{ message: string; success?: boolean }>()

  function saveCart(next: typeof cart, requireStorage = false) {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(next))
    } catch (error) {
      if (requireStorage) throw error
    }
    currentCart.current = next
    setCart(next)
  }

  function recordPurchase(accountId: number, key: string, submitted: typeof items) {
    const current = currentCart.current
    const claimed = submitted.map(({ offer_id, quantity }) => ({ offer_id, quantity }))
    saveCart({ ...current, claims: { ...current.claims, [accountId]: { key, items: claimed } } }, true)
  }

  function subtract(lines: typeof items, quantities: ReadonlyMap<number, number>) {
    return lines.map((item) => ({
      ...item, quantity: item.quantity - (quantities.get(item.offer_id) ?? 0),
    })).filter((item) => item.quantity > 0)
  }

  function reduceClaims(claims: typeof cart.claims, quantities: ReadonlyMap<number, number>) {
    return Object.fromEntries(Object.entries(claims).map(([id, claim]) =>
      [id, { ...claim, items: subtract(claim.items, quantities) }]))
  }

  function finishPurchase(accountId: number, key: string, purchased: boolean) {
    const current = currentCart.current
    const claim = current.claims[accountId]
    if (claim?.key !== key) return
    const claims = { ...current.claims }
    delete claims[accountId]
    const quantities = new Map(purchased ? claim.items.map((item) => [item.offer_id, item.quantity]) : [])
    const remaining = purchased ? subtract(current.items, quantities) : current.items
    // Removing the claim and subtracting the units in one write makes cleanup safe to repeat.
    saveCart({ items: remaining, claims: purchased ? reduceClaims(claims, quantities) : claims }, true)
    setPrices((previous) => new Map([...previous].filter(([id]) =>
      remaining.some((item) => item.offer_id === id))))
  }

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
    const current = currentCart.current
    const existing = current.items.find((item) => item.offer_id === offerId)
    if (!existing || quantity === existing.quantity) return
    const next = quantity === 0
      ? current.items.filter((item) => item !== existing)
      : current.items.map((item) => item === existing ? { ...item, quantity } : item)
    if (quantity > existing.quantity && (
      !settings || next.length > settings.cart.max_offers ||
      next.some((item) => item.quantity > settings.cart.max_keys_per_offer)
    )) return
    // Decreases consume the units already in the cart before units added later.
    const claims = quantity < existing.quantity
      ? reduceClaims(current.claims, new Map([[offerId, existing.quantity - quantity]]))
      : current.claims
    saveCart({ items: next, claims })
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

      const { items } = currentCart.current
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
      const current = currentCart.current
      const currentItem = current.items.find((item) => item.offer_id === offerId)
      saveCart({ ...current, items: currentItem
        ? current.items.map((item) => item === currentItem ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current.items, { offer_id: offerId, quantity: 1 }] })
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
    <CartContext.Provider value={{ items, prices, busy, add, setQuantity, rememberPrices, acceptPrice, recordPurchase, finishPurchase }}>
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
