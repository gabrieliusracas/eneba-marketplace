import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const project = 'marketplace-image-' + randomUUID()
const origin = 'http://127.0.0.1:5191'
const reviewerPassword = randomBytes(18).toString('hex')
const env = {
  ...process.env,
  MARKETPLACE_TEST_APP_KEY: 'base64:' + randomBytes(32).toString('base64'),
  MARKETPLACE_TEST_REVIEWER_PASSWORD: reviewerPassword,
  MARKETPLACE_TEST_BOOTSTRAP: 'true',
}

function compose(args, expectedFailure = '') {
  const result = spawnSync('docker', ['compose', '-f', 'compose.production-test.yaml', '-p', project, ...args], {
    cwd: root, env, encoding: 'utf8', stdio: expectedFailure ? 'pipe' : 'inherit',
  })
  if (result.error) throw result.error
  if (expectedFailure) {
    assert.equal(result.status, 1)
    const expected = 'Marketplace startup failed during ' + expectedFailure
    const startupLog = (result.stdout + result.stderr).replaceAll(reviewerPassword, '[redacted]')
      .replaceAll(env.MARKETPLACE_TEST_APP_KEY, '[redacted]')
    assert.ok(startupLog.includes(expected), startupLog)
    assert.ok(!result.stdout.includes(reviewerPassword))
  } else {
    assert.equal(result.status, 0, 'Compose failed: ' + args.join(' '))
  }
}

const cookies = new Map()
async function request(path, { method = 'GET', body, authenticated = false, headers = {} } = {}) {
  if (authenticated) {
    headers.Cookie = [...cookies].map(([key, value]) => key + '=' + value).join('; ')
    if (cookies.has('XSRF-TOKEN')) headers['X-XSRF-TOKEN'] = decodeURIComponent(cookies.get('XSRF-TOKEN'))
  }
  const response = await fetch(origin + path, {
    method,
    headers: { Origin: origin, Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  })
  if (authenticated) {
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';', 1)[0]
      const separator = pair.indexOf('=')
      cookies.set(pair.slice(0, separator), pair.slice(separator + 1))
    }
  }
  return response
}

try {
  compose(['build', 'web'])
  compose(['up', '-d', '--wait', 'db'])
  compose(['run', '--rm', '-e', 'DEPLOY_DB_ROLE=unexpected', 'web'], 'database connection and identity')
  compose(['run', '--rm', '-e', 'BOOTSTRAP_DEMO=false', 'web'], 'demo bootstrap')
  compose(['run', '--rm', '-e', 'DEMO_ACCOUNT_PASSWORD=', 'web'], 'demo bootstrap')
  compose(['up', '-d', '--wait', 'web'])

  for (const path of ['/', '/login', '/register', '/catalog', '/products/hades-steam-global', '/orders/1']) {
    const response = await request(path)
    assert.equal(response.status, 200, path)
    assert.equal(response.headers.get('cache-control'), 'no-cache', path)
    const html = await response.text()
    assert.match(html, /id="root"/)
    const head = await request(path, { method: 'HEAD' })
    assert.equal(head.status, 200, path)
    if (path === '/') {
      const asset = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
      assert.ok(asset, 'Expected a built JavaScript asset')
      assert.match((await request(asset)).headers.get('cache-control'), /immutable/)
    }
  }
  assert.equal((await request('/assets/missing.js')).status, 404)
  assert.equal((await request('/.env')).status, 403)
  const missingApi = await request('/api/not-a-route')
  assert.equal(missingApi.status, 404)
  assert.equal((await missingApi.json()).code, 'not_found')
  assert.equal((await request('/api/orders')).status, 401)
  const typoSearch = await request('/api/products?q=Hadess')
  assert.equal(typoSearch.status, 200)
  assert.ok((await typoSearch.json()).data.some(product => product.name === 'Hades'))

  const csrf = await request('/sanctum/csrf-cookie', { authenticated: true })
  assert.equal(csrf.status, 204)
  const sessionCookie = csrf.headers.getSetCookie().find(cookie => /httponly/i.test(cookie))
  assert.match(sessionCookie ?? '', /; secure/i)
  const login = await request('/login', {
    method: 'POST', authenticated: true,
    body: { email: 'reviewer@example.test', password: reviewerPassword },
  })
  assert.equal(login.status, 204)
  const history = await request('/api/orders', { authenticated: true })
  assert.equal(history.status, 200)
  assert.match(history.headers.get('cache-control'), /no-store/)
  const originalOrders = (await history.json()).data
  assert.ok(originalOrders.length > 0)

  const product = (await (await request('/api/products/hades-steam-global')).json()).data
  const offer = product.offers.find(offer => offer.in_stock)
  assert.ok(offer)
  const key = randomUUID()
  const checkout = () => request('/api/checkout', {
    method: 'POST', authenticated: true, headers: { 'Idempotency-Key': key },
    body: { items: [{ offer_id: offer.id, quantity: 1, expected_unit_price_minor: offer.price_minor }] },
  })
  const purchase = await checkout()
  assert.equal(purchase.status, 201)
  const order = (await purchase.json()).data
  assert.ok(order.id)
  assert.ok(order.items[0].code.startsWith('DEMO-NOT-REDEEMABLE-'), 'Expected a fictional key')

  compose(['restart', 'web'])
  compose(['up', '-d', '--wait', 'web'])
  delete env.MARKETPLACE_TEST_REVIEWER_PASSWORD
  env.MARKETPLACE_TEST_BOOTSTRAP = 'false'
  compose(['up', '-d', '--wait', '--force-recreate', 'web'])
  const replay = await checkout()
  assert.equal(replay.status, 200)
  assert.deepEqual((await replay.json()).data, order)
  const updatedHistory = await request('/api/orders', { authenticated: true })
  assert.equal((await updatedHistory.json()).data.length, originalOrders.length + 1)

  compose(['pause', 'db'])
  try {
    const unhealthy = await request('/up')
    assert.equal(unhealthy.status, 500)
    assert.deepEqual(await unhealthy.json(), { status: 'down' })
  } finally {
    compose(['unpause', 'db'])
  }
  assert.equal((await request('/up')).status, 200)

  // Only the disposable database may be left in this inconsistent state.
  compose(['exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'marketplace_image_test',
    '-d', 'marketplace_image_test', '-c', 'DELETE FROM demo_initializations'])
  env.MARKETPLACE_TEST_REVIEWER_PASSWORD = reviewerPassword
  compose(['run', '--rm', '--no-deps', '-e', 'BOOTSTRAP_DEMO=true', 'web'], 'demo bootstrap')
  assert.equal((await request('/api/orders', { authenticated: true })).status, 200)
  console.log('Production image routing, bootstrap guards, persistent sessions and orders, replay, and database health passed.')
} catch (error) {
  compose(['logs', '--tail', '30'])
  throw error
} finally {
  compose(['down', '--volumes', '--rmi', 'local'])
}
