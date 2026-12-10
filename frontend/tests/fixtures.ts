import type { Settings } from '../src/app/settings'
import type { CartLine, CartPreview } from '../src/cart/cart'

const pagination = { default_per_page: 12, max_per_page: 24, max_page: 100 }

export const settings: Settings = {
  cart: { max_offers: 20, max_keys_per_offer: 10 },
  checkout: { max_total_minor: 100000, currency_code: 'EUR' },
  catalog: { ...pagination, max_search_length: 100 },
  order_history: pagination,
  registration: { min_password_length: 8 },
}

export const buyer = { id: 1, name: 'Test Buyer', email: 'buyer@example.test' }
export const guest = () => Response.json({ code: 'unauthenticated' }, { status: 401 })
export const settingsResponse = () => Response.json({ data: settings })

export function cartLine(overrides: Partial<CartLine> = {}): CartLine {
  return {
    offer_id: 10,
    quantity: 1,
    product: { name: 'Hollow Knight', slug: 'hollow-knight', platform: 'steam', region: 'global', image_url: '/test.webp' },
    seller: { name: 'Pixel Post' },
    unit_price_minor: 499,
    line_total_minor: 499,
    available_quantity: 3,
    status: 'available',
    ...overrides,
  }
}

export function previewResponse(items: CartLine[]) {
  const canCheckout = items.every((line) => line.status === 'available')
  const data: CartPreview = {
    can_checkout: canCheckout,
    checkout_blocked_reason: canCheckout ? null : 'cart_changed',
    items,
    total_minor: canCheckout ? items.reduce((total, line) => total + (line.line_total_minor ?? 0), 0) : null,
    max_total_minor: settings.checkout.max_total_minor,
  }
  return Response.json({ data })
}
