import 'dotenv/config'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { test } from 'node:test'

test('session, inventory and seeded order history persist after API restart', async () => {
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
    const login = await fetch(origin + '/api/login', {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: process.env.DEMO_CUSTOMER_EMAIL, password: process.env.DEMO_CUSTOMER_PASSWORD })
    })
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie').split(';')[0]
    const headers = { cookie }
    const get = async path => {
      const response = await fetch(origin + '/api' + path, { headers })
      assert.equal(response.status, 200)
      return response.json()
    }
    const catalog = await get('/products')
    const orders = await get('/orders')
    assert.ok(orders.length > 0, 'Run npm run db:examples before this test.')
    await stop()
    await start()
    assert.equal((await get('/session')).role, 'customer')
    assert.deepEqual(await get('/orders'), orders)
    assert.deepEqual(await get('/products'), catalog)
  } finally { await stop() }
})
