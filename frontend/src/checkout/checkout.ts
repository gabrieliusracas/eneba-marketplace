import { ApiError, request, type Resource } from '../api/client'
import { csrfHeaders, refreshCsrf } from '../api/csrf'
import type { Account } from '../app/session'
import { isCartItem, maxCartOffers, type CartItem, type CartLine } from '../cart/cart'

export type CheckoutItem = CartItem & { expected_unit_price_minor: number }
export type Attempt = { key: string; items: CheckoutItem[] }

export type Order = {
  id: number
  created_at: string
  currency_code: string
  total_minor: number
  items: { code: string; unit_price_minor: number; product: NonNullable<CartLine['product']> }[]
}

export function attemptStorage(accountId: number) {
  return 'game-market-checkout:' + accountId
}

export function readAttempt(storageKey: string): Attempt | null {
  const value = sessionStorage.getItem(storageKey)
  if (value === null) return null
  const attempt = JSON.parse(value) as Partial<Attempt> | null
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  if (!attempt || typeof attempt !== 'object' || Object.keys(attempt).length !== 2 ||
    typeof attempt.key !== 'string' || !uuid.test(attempt.key) ||
    !Array.isArray(attempt.items) || !attempt.items.length || attempt.items.length > maxCartOffers) {
    throw new Error('The saved checkout could not be read.')
  }
  const seen = new Set<number>()
  for (const item of attempt.items as unknown[]) {
    if (!isCartItem(item) || seen.has(item.offer_id) || Object.keys(item).length !== 3 ||
      !('expected_unit_price_minor' in item) || typeof item.expected_unit_price_minor !== 'number' ||
      !Number.isSafeInteger(item.expected_unit_price_minor) || item.expected_unit_price_minor < 1) {
      throw new Error('The saved checkout items could not be verified.')
    }
    seen.add(item.offer_id)
  }
  return { key: attempt.key, items: attempt.items }
}

export async function submitCheckout(accountId: number, attempt: Attempt, lifetime: AbortSignal, onDispatch: () => void) {
  const signal = AbortSignal.any([lifetime, AbortSignal.timeout(15000)])
  await refreshCsrf(signal)
  const headers = new Headers(await csrfHeaders(signal))
  const account = await request<Account>('/api/user', { signal })
  if (account.id !== accountId) throw new Error('The checkout account changed.')
  headers.set('Idempotency-Key', attempt.key)
  signal.throwIfAborted()
  onDispatch()
  const { data } = await request<Resource<Pick<Order, 'id'>>>('/api/checkout', {
    method: 'POST', headers, body: { items: attempt.items }, signal, redirect: 'error',
  })
  if (!Number.isSafeInteger(data?.id) || data.id < 1) throw new Error('Invalid checkout response.')
  return data.id
}

export function definitiveRejection(error: unknown, recovering: boolean) {
  if (!(error instanceof ApiError)) return false
  const { status, problem: { code } } = error
  if (status === 409 && ['cart_changed', 'total_limit_exceeded', 'idempotency_key_reused'].includes(code ?? '')) {
    return true
  }
  // These responses can reject a retry before the server looks up an earlier purchase.
  return !recovering && (
    (status === 401 && code === 'unauthenticated') ||
    (status === 419 && code === 'csrf_token_mismatch') ||
    (status === 422 && code === 'validation_failed') ||
    (status === 429 && code === 'rate_limited')
  )
}
