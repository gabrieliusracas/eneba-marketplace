import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it } from 'vitest'
import { buyer, cartLine, previewResponse, settingsResponse } from '../../tests/fixtures'
import { stubFetch } from '../../tests/setup'
import App from '../App'
import { cartStorageKey } from '../cart/cart'
import { attemptStorage } from './checkout'

const checkoutRoutes = {
  'GET /api/user': () => Response.json(buyer),
  'GET /api/settings': settingsResponse,
  'GET /sanctum/csrf-cookie': () => new Response(null, { status: 204 }),
}

beforeEach(() => {
  window.history.replaceState(null, '', '/checkout')
  localStorage.setItem(cartStorageKey, JSON.stringify([{ offer_id: 10, quantity: 1 }]))
})

it('refreshes a price conflict and uses a fresh UUID only after reconfirmation', async () => {
  const attempts: { key: string | null; body: unknown }[] = []
  stubFetch({
    ...checkoutRoutes,
    'POST /api/cart/preview': () => previewResponse([
      attempts.length ? cartLine({ unit_price_minor: 599, line_total_minor: 599 }) : cartLine(),
    ]),
    'POST /api/checkout': ({ headers, body }) => {
      attempts.push({ key: new Headers(headers).get('Idempotency-Key'), body: JSON.parse(String(body)) })
      return attempts.length === 1
        ? Response.json({ code: 'cart_changed' }, { status: 409 })
        : Response.json({ data: { id: 12 } }, { status: 201 })
    },
    'GET /api/orders/12': () => new Response(null, { status: 503 }),
  })
  const user = userEvent.setup()
  render(<App />)
  const pay = await screen.findByRole('button', { name: 'Confirm and pay' })
  await screen.findByText(/Quantity 1/)
  await user.click(pay)
  expect(await screen.findByText(/review the refreshed cart/i)).toBeVisible()
  expect(await screen.findByText(/Price changed from/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Confirm and pay' })).toBeDisabled()
  expect(attempts).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Accept updated prices' }))
  await user.click(screen.getByRole('button', { name: 'Confirm and pay' }))
  await screen.findByRole('heading', { name: 'Order confirmation' })
  expect(attempts.map(({ body }) => body)).toEqual([499, 599].map((price) => ({
    items: [{ offer_id: 10, quantity: 1, expected_unit_price_minor: price }],
  })))
  expect(attempts[0].key).toMatch(/^[a-f0-9-]{36}$/)
  expect(attempts[1].key).toMatch(/^[a-f0-9-]{36}$/)
  expect(attempts[1].key).not.toBe(attempts[0].key)
})

it('preserves an unreadable saved attempt and pauses checkout', async () => {
  sessionStorage.setItem(attemptStorage(buyer.id), '{')
  stubFetch({
    ...checkoutRoutes,
    'POST /api/cart/preview': () => previewResponse([cartLine()]),
    'GET /api/orders': () => Response.json({ data: [], meta: { current_page: 1, last_page: 1 } }),
  })
  const user = userEvent.setup()
  render(<App />)
  expect(await screen.findByText(/Checkout is paused/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Confirm and pay' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Retry original purchase' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'View order history' }))
  expect(await screen.findByRole('heading', { name: 'Order history' })).toBeVisible()
  expect(sessionStorage.getItem(attemptStorage(buyer.id))).toBe('{')
})

it('preserves an unresolved attempt after a rejected retry and reconciles only purchased units', async () => {
  const key = '63e106d0-64e9-4cdd-8464-f902c48b37d3'
  const submitted = [{ offer_id: 10, quantity: 1, expected_unit_price_minor: 499 }]
  const saved = JSON.stringify({ key, items: submitted })
  sessionStorage.setItem(attemptStorage(buyer.id), saved)
  localStorage.setItem(cartStorageKey, JSON.stringify({
    items: [{ offer_id: 10, quantity: 2 }],
    claims: { [buyer.id]: { key, items: [{ offer_id: 10, quantity: 1 }] } },
  }))
  let retries = 0
  let account = { ...buyer, id: 2 }
  stubFetch({
    ...checkoutRoutes,
    'GET /api/user': () => Response.json(account),
    'POST /api/cart/preview': ({ body }) => {
      const { quantity } = JSON.parse(String(body)).items[0]
      return previewResponse([cartLine({ quantity, line_total_minor: quantity * 499 })])
    },
    'POST /api/checkout': ({ headers, body }) => {
      expect(new Headers(headers).get('Idempotency-Key')).toBe(key)
      expect(JSON.parse(String(body))).toEqual({ items: submitted })
      return ++retries === 1
        ? Response.json({ code: 'csrf_token_mismatch' }, { status: 419 })
        : Response.json({ data: { id: 12 } })
    },
    'GET /api/orders/12': () => new Response(null, { status: 503 }),
  })
  const user = userEvent.setup()
  render(<App />)
  expect(await screen.findByRole('button', { name: 'Confirm and pay' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Retry original purchase' })).not.toBeInTheDocument()
  account = buyer
  fireEvent.focus(window)
  await user.click(await screen.findByRole('button', { name: 'Retry original purchase' }))
  expect(await screen.findByText(/could not confirm the purchase/)).toBeVisible()
  expect(sessionStorage.getItem(attemptStorage(buyer.id))).toBe(saved)
  await user.click(await screen.findByRole('button', { name: 'Retry original purchase' }))
  await screen.findByRole('heading', { name: 'Order confirmation' })
  expect(sessionStorage.getItem(attemptStorage(buyer.id))).toBeNull()

  await user.click(screen.getByRole('button', { name: /Cart, 1 item/ }))
  await user.click(await screen.findByRole('link', { name: 'View cart' }))
  const quantity = await within(screen.getByRole('main')).findByRole('group', { name: /Quantity for Hollow Knight/ })
  expect(quantity).toHaveTextContent('1')
})
