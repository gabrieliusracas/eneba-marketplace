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

it('keeps focus on the results status when paging through order history', async () => {
  window.history.replaceState(null, '', '/orders?per_page=1')
  let page = 1
  stubFetch({
    'GET /api/user': () => Response.json(buyer),
    'GET /api/settings': settingsResponse,
    'GET /api/orders': () => Response.json({
      data: [{ id: page, created_at: '2026-01-02T10:00:00Z', currency_code: 'EUR', total_minor: 499, items_count: 1 }],
      meta: { current_page: page, last_page: 2 },
    }),
  })
  const user = userEvent.setup()
  render(<App />)
  const purchases = await screen.findByRole('region', { name: 'Purchases' })
  const next = await screen.findByRole('link', { name: 'Next' })
  page = 2
  next.focus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('heading', { name: 'Order #2' })).toBeVisible()
  expect(purchases.querySelector('[role="status"]')).toHaveFocus()
  expect(document.activeElement).toHaveTextContent('Showing orders on page 2 of 2.')
  expect(window.location.search).toBe('?per_page=1&page=2')

  page = 1
  screen.getByRole('link', { name: 'Previous' }).focus()
  await user.keyboard('{Enter}')
  expect(await screen.findByRole('heading', { name: 'Order #1' })).toBeVisible()
  expect(purchases.querySelector('[role="status"]')).toHaveFocus()
})
