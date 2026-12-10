import { createContext, useContext } from 'react'
import { request, type Resource } from '../api/client'
import type { CatalogProduct } from '../products/catalogProduct'

export type CartItem = { offer_id: number; quantity: number }
export const maxCartOffers = 100

export function isCartItem(value: unknown): value is CartItem {
  return value !== null && typeof value === 'object' &&
    'offer_id' in value && typeof value.offer_id === 'number' &&
    Number.isSafeInteger(value.offer_id) && value.offer_id > 0 &&
    'quantity' in value && typeof value.quantity === 'number' &&
    Number.isSafeInteger(value.quantity) && value.quantity > 0 && value.quantity <= 50
}

type PurchaseClaim = { key: string; items: CartItem[] }
type CartState = { items: CartItem[]; claims: Record<number, PurchaseClaim> }

export type CartLine = CartItem & {
  product: Pick<CatalogProduct, 'slug' | 'name' | 'image_url' | 'platform' | 'region'> | null
  seller: { name: string } | null
  unit_price_minor: number | null
  line_total_minor: number | null
  available_quantity: number
  status: 'available' | 'unavailable' | 'insufficient_stock'
}

export type CartPreview = {
  can_checkout: boolean
  items: CartLine[]
  total_minor: number | null
  max_total_minor: number
  checkout_blocked_reason: 'cart_changed' | 'total_limit_exceeded' | null
}

type CartContextValue = {
  items: CartItem[]
  busy: boolean
  prices: ReadonlyMap<number, number>
  add: (name: string, shownPrice: number, resolveOffer: () => Promise<number | undefined>) => Promise<void>
  setQuantity: (offerId: number, quantity: number) => void
  rememberPrices: (lines: CartLine[]) => void
  acceptPrice: (offerId: number, price: number) => void
  recordPurchase: (accountId: number, key: string, items: CartItem[]) => void
  finishPurchase: (accountId: number, key: string, purchased: boolean) => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('useCart requires CartProvider.')
  return cart
}

export function previewCart(items: CartItem[], signal?: AbortSignal) {
  return request<Resource<CartPreview>>('/api/cart/preview', {
    method: 'POST',
    body: { items },
    signal,
  })
}

export const cartStorageKey = 'game-market-cart'

export function readCart(): CartState {
  try {
    const stored = JSON.parse(localStorage.getItem(cartStorageKey) ?? '[]')
    const saved: unknown = Array.isArray(stored) ? stored : stored?.items

    // These are the backend's technical ceilings. Business limits are checked against live settings.
    const items = new Map<number, CartItem>()
    for (const item of Array.isArray(saved) ? saved : []) {
      if (items.size === maxCartOffers) break
      if (!isCartItem(item) || items.has(item.offer_id)) continue
      items.set(item.offer_id, { offer_id: item.offer_id, quantity: item.quantity })
    }
    const claims: CartState['claims'] = {}
    for (const [account, claim] of Object.entries<PurchaseClaim>(stored?.claims ?? {})) {
      if (!/^[1-9][0-9]*$/.test(account) || !claim || typeof claim.key !== 'string' ||
        !Array.isArray(claim.items) || claim.items.length > maxCartOffers || !claim.items.every(isCartItem)) continue
      claims[Number(account)] = claim
    }
    return { items: [...items.values()], claims }
  } catch {
    return { items: [], claims: {} }
  }
}
