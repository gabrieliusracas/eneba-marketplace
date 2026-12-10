import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { buyer, guest, settingsResponse } from '../../tests/fixtures'
import { stubFetch } from '../../tests/setup'
import App from '../App'

it('retries a failed history read and removes protected content when the session expires', async () => {
  window.history.replaceState(null, '', '/orders')
  let expired = false
  let historyReads = 0
  stubFetch({
    'GET /api/user': () => expired ? guest() : Response.json(buyer),
    'GET /api/settings': settingsResponse,
    'GET /api/orders': () => ++historyReads === 1
      ? new Response(null, { status: 503 })
      : Response.json({
        data: [{ id: 12, created_at: '2026-01-02T10:00:00Z', currency_code: 'EUR', total_minor: 499, items_count: 1 }],
        meta: { current_page: 1, last_page: 1 },
      }),
    'GET /api/orders/12': () => {
      expired = true
      return guest()
    },
  })
  const user = userEvent.setup()
  render(<App />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Your orders could not load.')
  await user.click(screen.getByRole('button', { name: 'Retry' }))
  await user.click(await screen.findByRole('link', { name: 'View order #12' }))
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Order details' })).not.toBeInTheDocument()
  expect(window.location.pathname + window.location.search).toBe('/login?returnTo=%2Forders%2F12')
})
