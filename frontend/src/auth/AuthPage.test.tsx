import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { buyer, guest, settingsResponse } from '../../tests/fixtures'
import { stubFetch } from '../../tests/setup'
import App from '../App'

it('shows registration errors and preserves input while preventing a repeated pending submission', async () => {
  window.history.replaceState(null, '', '/register')
  const response = Promise.withResolvers<Response>()
  let submissions = 0
  stubFetch({
    'GET /api/user': guest,
    'GET /api/settings': settingsResponse,
    'POST /register': () => {
      submissions++
      return response.promise
    },
  })
  const user = userEvent.setup()
  render(<App />)
  const form = await screen.findByRole('region', { name: 'Create account' })
  const submit = within(form).getByRole('button', { name: 'Create account' })
  const email = within(form).getByLabelText('Email', { exact: true })
  await user.type(within(form).getByLabelText('Name', { exact: true }), 'Test Buyer')
  await user.type(email, 'buyer@example.test')
  await user.type(within(form).getByLabelText('Password', { exact: true }), 'test-password')
  const confirmation = within(form).getByLabelText('Confirm password', { exact: true })
  await user.type(confirmation, 'another-password')
  await user.click(submit)
  expect(await within(form).findByText('Enter the same password again.')).toBeVisible()
  expect(submissions).toBe(0)
  await user.clear(confirmation)
  await user.type(confirmation, 'test-password')
  await user.click(submit)
  expect(within(form).getByRole('button', { name: /Creating account/ })).toBeDisabled()
  await user.click(submit)
  expect(submissions).toBe(1)
  response.resolve(Response.json({
    code: 'validation_failed',
    errors: { email: ['That email is already registered.'] },
  }, { status: 422 }))
  expect(await within(form).findByText('That email is already registered.')).toBeVisible()
  expect(email).toHaveValue('buyer@example.test')
  expect(email).toHaveAccessibleDescription('That email is already registered.')
})

it('recovers a failed session check and returns to order history after login', async () => {
  window.history.replaceState(null, '', '/orders?page=1')
  let checks = 0
  let signedIn = false
  stubFetch({
    'GET /api/user': () => {
      if (checks++ === 0) return new Response(null, { status: 503 })
      return signedIn ? Response.json(buyer) : guest()
    },
    'GET /api/settings': settingsResponse,
    'POST /login': () => {
      signedIn = true
      return new Response(null, { status: 204 })
    },
    'GET /api/orders': () => Response.json({ data: [], meta: { current_page: 1, last_page: 1 } }),
  })
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: 'Retry' }))
  const form = await screen.findByRole('region', { name: 'Sign in' })
  await user.type(within(form).getByLabelText('Email', { exact: true }), buyer.email)
  await user.type(within(form).getByLabelText('Password', { exact: true }), 'test-password')
  await user.click(within(form).getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('heading', { name: 'Order history' })).toBeVisible()
  expect(await screen.findByText(/placed any orders yet/)).toBeVisible()
  expect(window.location.pathname + window.location.search).toBe('/orders?page=1')
})
