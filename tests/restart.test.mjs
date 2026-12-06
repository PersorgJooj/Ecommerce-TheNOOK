import 'dotenv/config'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { test } from 'node:test'

test('sessions, inventory, orders, simulated payments and saved sales reports persist after API restart', async () => {
  const port = process.env.TEST_RESTART_PORT || '3101'
  const origin = 'http://localhost:' + port
  let server
  async function start() {
    server = spawn(process.execPath, ['server/app.mjs'], { env: { ...process.env, PORT: port, HOST: '127.0.0.1', APP_ORIGIN: origin }, stdio: 'inherit' })
    for (let attempt = 0; attempt < 40; attempt++) {
      if (server.exitCode !== null) throw new Error('Restart test server exited.')
      const response = await fetch(origin + '/api/health').catch(() => undefined)
      if (response?.ok) return
      await delay(100)
    }
    throw new Error('Restart test server never became ready.')
  }
  async function stop() {
    if (!server || server.exitCode !== null) return
    const exited = once(server, 'exit')
    server.kill()
    await exited
  }
  try {
    await start()
    async function login(email, password) {
      const response = await fetch(origin + '/api/login', {
        method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      assert.equal(response.status, 200)
      return response.headers.get('set-cookie').split(';')[0]
    }
    const customer = await login(process.env.DEMO_CUSTOMER_EMAIL, process.env.DEMO_CUSTOMER_PASSWORD)
    const owner = await login(process.env.DEMO_OWNER_EMAIL, process.env.DEMO_OWNER_PASSWORD)
    async function get(path, cookie = customer) {
      const response = await fetch(origin + '/api' + path, { headers: { cookie } })
      assert.equal(response.status, 200)
      return response.json()
    }
    const catalog = await get('/products')
    const orders = await get('/orders')
    const ready = orders.find(order => order.status === 'ready_for_pickup')
    assert.ok(ready, 'Run npm run db:examples on a fresh migrated test database.')
    const receipt = await get('/orders/' + ready.id)
    assert.ok(receipt.simulated_payment_confirmed_at)
    const generated = await fetch(origin + '/api/owner/reports', {
      method: 'POST', headers: { origin, cookie: owner, 'Content-Type': 'application/json' }, body: '{}'
    })
    assert.equal(generated.status, 201)
    const saved = await generated.json()
    assert.ok(saved.sales.count >= 1)
    await stop()
    await start()
    assert.equal((await get('/session')).role, 'customer')
    assert.equal((await get('/session', owner)).role, 'owner')
    assert.deepEqual(await get('/orders'), orders)
    assert.deepEqual(await get('/orders/' + ready.id), receipt)
    assert.deepEqual(await get('/products'), catalog)
    assert.deepEqual(await get('/owner/reports/saved/' + saved.id, owner), saved)
  } finally { await stop() }
})
