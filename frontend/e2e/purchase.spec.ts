import { expect, test, type Page } from '@playwright/test'

const password = 'Fictional-e2e-password-42'

async function addSellerOffer(page: Page) {
  await page.getByRole('region', { name: 'Seller offers' }).getByRole('listitem')
    .filter({ hasText: 'Pixel Post' }).getByRole('button', { name: 'Add to cart' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'View cart' }).click()
  await expect(page.getByRole('heading', { name: 'My cart' })).toBeVisible()
}

async function registerForCheckout(page: Page, email: string) {
  await page.getByRole('link', { name: 'Proceed to checkout' }).click()
  await page.getByRole('main').getByRole('link', { name: 'Create account' }).click()
  await page.getByLabel('Name', { exact: true }).fill('E2E Shopper')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/checkout$/)
}

test.use({ locale: 'en-IE' })

test('guest cart survives registration and the purchase is available after signing back in', async ({ page }) => {
  const email = 'journey@example.test'
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/catalog?q=Hollow+Knight')
  await expect(page).toHaveTitle('Catalog | Game Market')
  await page.getByRole('link', { name: /Hollow Knight/ }).click()
  await expect(page).toHaveTitle('Hollow Knight | Game Market')
  await addSellerOffer(page)
  await page.getByRole('button', { name: /Increase quantity/ }).click()
  const quantity = page.getByRole('group', { name: /Quantity for Hollow Knight/ })
  await expect(quantity).toHaveText('2')
  await page.reload()
  await expect(quantity).toHaveText('2')
  await registerForCheckout(page, email)
  await expect(page.getByText(/Quantity 2/)).toBeVisible()
  await page.getByRole('button', { name: 'Confirm and pay' }).click()
  await expect(page.getByRole('heading', { name: 'Your digital keys' })).toBeVisible()
  const keys = page.locator('code')
  await expect(keys).toHaveCount(2)
  const deliveredKeys = await keys.allTextContents()
  expect(new Set(deliveredKeys).size).toBe(2)
  expect(deliveredKeys.every((key) => key.startsWith('E2E-FICTIONAL-hollow-knight'))).toBe(true)
  const orderUrl = page.url()
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible()
  await page.getByRole('button', { name: 'E2E Shopper, account menu', exact: true }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()

  await page.goto(orderUrl)
  await expect(page).toHaveURL(/\/login\?returnTo=/)
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL(orderUrl)
  await page.getByRole('link', { name: 'Back to order history' }).click()
  await expect(page).toHaveTitle('Order history | Game Market')
  await page.getByRole('link', { name: /View order #/ }).click()
  await expect(keys).toHaveText(deliveredKeys)
  const historicalOrder = page.getByRole('region', { name: 'Your digital keys' })
  await expect(historicalOrder.getByText('Paid €5.99', { exact: true })).toHaveCount(2)
  await expect(historicalOrder.getByText(/^Order #.*€11\.98$/)).toBeVisible()
})

test('reload recovers a committed checkout whose response was lost', async ({ page }) => {
  await page.goto('/products/portal-2-steam-global')
  await addSellerOffer(page)
  await registerForCheckout(page, 'recovery@example.test')
  const checkoutUrl = '**/api/checkout'
  let original: { key: string; payload: unknown; orderId: number } | undefined
  await page.route(checkoutUrl, async (route) => {
    const request = route.request()
    const response = await route.fetch({ maxRedirects: 0 })
    expect(response.status()).toBe(201)
    original = {
      key: request.headers()['idempotency-key'],
      payload: request.postDataJSON(),
      orderId: (await response.json()).data.id,
    }
    await route.abort()
  }, { times: 1 })

  await page.getByRole('button', { name: 'Confirm and pay' }).click()
  await expect(page.getByText(/could not confirm the purchase/)).toBeVisible()
  expect(original).toBeDefined()
  await page.reload()
  const replayResponse = page.waitForResponse((response) =>
    response.url().endsWith('/api/checkout') && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Retry original purchase' }).click()
  const replay = await replayResponse
  expect(replay.status()).toBe(200)
  expect(replay.request().headers()['idempotency-key']).toBe(original?.key)
  expect(replay.request().postDataJSON()).toEqual(original?.payload)
  await expect(page).toHaveURL('/orders/' + original?.orderId)
  const key = page.locator('code')
  await expect(key).toHaveText(/^E2E-FICTIONAL-portal-2/)
  const deliveredKey = await key.innerText()
  const storage = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
  expect(storage).not.toContain(deliveredKey)
  await page.getByRole('link', { name: 'Order history', exact: true }).click()
  await expect(page.getByRole('link', { name: /View order #/ })).toHaveCount(1)
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible()
})
