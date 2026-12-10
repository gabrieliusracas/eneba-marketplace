import { createContext, useContext } from 'react'
import { request, type Resource } from '../api/client'
import type { CatalogProduct } from '../products/catalogProduct'

export type CartItem = { offer_id: number; quantity: number }

export type CartLine = CartItem & {
  product: Pick<CatalogProduct, 'slug' | 'name' | 'image_url' | 'platform' | 'region'> | null
  seller: { name: string } | null
  unit_price_minor: number | null
  line_total_minor: number | null
  available_quantity: number
  status: 'available' | 'unavailable' | 'insufficient_stock'
}

export type CartPreview = {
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

export function readCart(): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartStorageKey) ?? '[]')
    if (!Array.isArray(saved)) return []

    // These are the backend's technical ceilings. Business limits are checked against live settings.
    const items = new Map<number, CartItem>()
    for (const item of saved) {
      if (items.size === 100) break
      if (!item || !Number.isSafeInteger(item.offer_id) || item.offer_id < 1 ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 50 ||
        items.has(item.offer_id)) continue
      items.set(item.offer_id, { offer_id: item.offer_id, quantity: item.quantity })
    }
    return [...items.values()]
  } catch {
    return []
  }
}
