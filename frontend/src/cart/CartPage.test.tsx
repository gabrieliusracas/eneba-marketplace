import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { cartLine, guest, previewResponse, settingsResponse } from '../../tests/fixtures'
import { stubFetch } from '../../tests/setup'
import App from '../App'
import { cartStorageKey } from './cart'

it('allows reducing stock and removing an unavailable offer, without accepting a stale preview', async () => {
  window.history.replaceState(null, '', '/cart')
  localStorage.setItem(cartStorageKey, JSON.stringify([{ offer_id: 10, quantity: 2 }, { offer_id: 11, quantity: 1 }]))
  const unavailable = cartLine({ offer_id: 11, product: null, status: 'unavailable', unit_price_minor: null })
  const stale = Promise.withResolvers<Response>()
  const current = Promise.withResolvers<Response>()
  let previews = 0
  stubFetch({
    'GET /api/user': guest,
    'GET /api/settings': settingsResponse,
    'POST /api/cart/preview': () => {
      previews++
      if (previews === 1) return new Response(null, { status: 503 })
      if (previews === 2) return previewResponse([
        cartLine({ quantity: 2, available_quantity: 1, status: 'insufficient_stock' }), unavailable,
      ])
      return previews === 3 ? stale.promise : current.promise
    },
  })
  const user = userEvent.setup()
  render(<App />)
  const main = within(screen.getByRole('main'))
  await user.click(await main.findByRole('button', { name: /Retry/ }))
  expect(await main.findByText(/Only 1 in stock/)).toBeVisible()
  await user.click(main.getByRole('button', { name: /Decrease quantity for Hollow Knight/ }))
  await user.click(main.getByRole('button', { name: /Remove Offer #11/ }))

  const summary = within(main.getByRole('complementary', { name: 'Order summary' }))
  await act(async () => stale.resolve(previewResponse([cartLine(), cartLine({ offer_id: 11 })])))
  expect(summary.getByText('—')).toBeVisible()
  expect(main.getByRole('button', { name: /Increase quantity/ })).toHaveAttribute('aria-disabled', 'true')

  current.resolve(previewResponse([cartLine()]))
  expect(await summary.findByText('€4.99')).toBeVisible()
  expect(main.getByRole('button', { name: /Increase quantity/ })).toHaveAttribute('aria-disabled', 'false')
  expect(main.queryByRole('button', { name: /Remove Offer #11/ })).not.toBeInTheDocument()
})
