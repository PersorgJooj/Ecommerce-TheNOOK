import 'dotenv/config'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { makePool } from '../server/db.mjs'

const base = process.env.TEST_BASE_URL || 'http://localhost:3100'
const sampleFront = await readFile('public/demo/no-001-front.webp')
const sampleBack = await readFile('public/demo/no-001-back.webp')

function client() {
  let cookie = ''
  return async (path, { method = 'GET', body, origin = base } = {}) => {
    const form = body instanceof FormData
    const headers = { origin, cookie }
    if (body !== undefined && !form) headers['content-type'] = 'application/json'
    const response = await fetch(base + '/api' + path, {
      method, headers, body: body === undefined ? undefined : form ? body : JSON.stringify(body)
    })
    const issued = response.headers.get('set-cookie')
    if (issued) cookie = issued.split(';')[0]
    return { status: response.status, data: await response.json() }
  }
}
async function expectStatus(promise, status) {
  const result = await promise
  assert.equal(result.status, status, JSON.stringify(result.data))
  return result.data
}
const post = (api, path, body) => api(path, { method: 'POST', body })
const acknowledge = (api, id) => post(api, '/orders/' + id + '/payment-acknowledgement')
const patch = (api, path, body) => api(path, { method: 'PATCH', body })
const transition = (api, id, action, extra = {}) => post(api, '/owner/orders/' + id + '/transition', { action, ...extra })
const fields = category => ({
  sku: 'API-' + randomUUID().slice(0, 12), name: 'Integration garment', category_id: category, brand: '',
  size: 'M', color: 'Black', condition: 'Good', measurements: '', description: 'Integration fixture',
  flaws: 'None observed', price: 24125, stock: 1, status: 'published'
})
function listingForm(fields, pictures) {
  const form = new FormData()
  Object.entries(fields).forEach(([name, value]) => form.set(name, String(value)))
  Object.entries(pictures).forEach(([name, bytes]) => form.set(name, new Blob([bytes], { type: 'image/webp' }), name + '.webp'))
  return form
}
const quoted = (lines, quote) => ({ lines, quote: quote.quote, key: randomUUID(), contact: 'Demo API', phone: '09171234567', notes: '', acknowledged: true })

test('PostgreSQL API, role boundaries, uploads, checkout contention and pickup lifecycle', async () => {
  assert.ok(process.env.DEMO_OWNER_EMAIL && process.env.DEMO_OWNER_PASSWORD, 'Configure the seeded demo owner in .env.')
  const visitor = client(), owner = client(), buyerA = client(), buyerB = client()
  const publishedFixtures = []
  const admin = makePool(process.env.DATABASE_ADMIN_URL)
  try {
    await expectStatus(visitor('/health'), 200)
    const catalog = await expectStatus(visitor('/products'), 200)
    assert.ok(catalog.length >= 12)
    assert.ok(catalog.some(product => product.stock === 0))
    const lines = [{ id: catalog[0].id, quantity: 1 }]
    await expectStatus(post(visitor, '/quote', lines), 401)
    await expectStatus(visitor('/owner/products'), 401)

    const email = 'api-' + randomUUID() + '@nook.test'
    const password = randomUUID()
    const register = { name: 'API test buyer', email, password, role: 'owner' }
    await expectStatus(visitor('/register', { method: 'POST', origin: 'http://invalid.test', body: register }), 403)
    assert.equal((await expectStatus(post(buyerA, '/register', register), 200)).role, 'customer')
    await expectStatus(post(buyerB, '/register', { ...register, email: 'second-' + email }), 200)
    await expectStatus(buyerA('/owner/customers'), 403)
    await expectStatus(patch(buyerA, '/account', { name: 'Updated buyer' }), 200)
    assert.equal((await expectStatus(buyerA('/session'), 200)).name, 'Updated buyer')
    await expectStatus(post(buyerA, '/logout'), 200)
    assert.equal(await expectStatus(buyerA('/session'), 200), null)
    await expectStatus(post(buyerA, '/login', { email, password }), 200)
    await expectStatus(post(owner, '/login', { email: process.env.DEMO_OWNER_EMAIL, password: process.env.DEMO_OWNER_PASSWORD }), 200)
    await expectStatus(post(owner, '/quote', lines), 403)

    const category = await expectStatus(post(owner, '/owner/categories', { name: 'API-' + randomUUID().slice(0, 8) }), 200)
    await expectStatus(patch(owner, '/owner/categories/' + category.id, { name: category.name + '-edited' }), 200)
    const input = fields(category.id)
    await expectStatus(post(owner, '/owner/products', listingForm(input, { front: Buffer.from('fake webp'), back: sampleBack })), 400)
    await expectStatus(post(owner, '/owner/products', listingForm(input, { front: sampleFront })), 400)
    const garment = await expectStatus(post(owner, '/owner/products', listingForm(input, { front: sampleFront, back: sampleBack })), 201)
    publishedFixtures.push(garment)
    const second = await expectStatus(post(owner, '/owner/products', listingForm(fields(category.id), { front: sampleFront, back: sampleBack })), 201)
    publishedFixtures.push(second)
    assert.notEqual(garment.front, garment.back)
    assert.equal((await fetch(base + garment.front)).headers.get('content-type'), 'image/webp')
    const edited = await expectStatus(patch(owner, '/owner/products/' + garment.id,
      listingForm({ ...input, name: 'Edited integration garment', stock: 999 }, { back: sampleFront })), 200)
    assert.equal(edited.stock, 1)
    assert.notEqual(edited.back, garment.back)
    assert.equal((await expectStatus(visitor('/products/' + garment.id), 200)).name, edited.name)

    const cart = [{ id: garment.id, quantity: 1 }]
    const quote = await expectStatus(post(buyerA, '/quote', cart), 200)
    const invalidContact = await expectStatus(post(buyerA, '/orders', { ...quoted(cart, quote), contact: ' ', phone: '12345' }), 400)
    assert.match(invalidContact.fields.contact, /contact name/)
    assert.match(invalidContact.fields.phone, /Philippine mobile number/)
    assert.doesNotMatch(JSON.stringify(invalidContact), /regex|pattern|\^/)
    assert.equal((await expectStatus(visitor('/products/' + garment.id), 200)).stock, 1)
    await expectStatus(post(buyerA, '/orders', { ...quoted(cart, quote), quote: '0'.repeat(64), total: 1 }), 409)
    assert.equal((await expectStatus(visitor('/products/' + garment.id), 200)).stock, 1)
    const mixed = [...cart, { id: second.id, quantity: 1 }]
    const mixedQuote = await expectStatus(post(buyerA, '/quote', mixed), 200)
    await expectStatus(patch(owner, '/owner/inventory/' + second.id, { delta: -1 }), 200)
    await expectStatus(post(buyerA, '/orders', quoted(mixed, mixedQuote)), 409)
    assert.equal((await expectStatus(visitor('/products/' + garment.id), 200)).stock, 1)
    await expectStatus(patch(owner, '/owner/inventory/' + second.id, { delta: 1 }), 200)
    const a = { ...quoted(cart, quote), total: 1 }
    const b = quoted(cart, quote)
    const contenders = [[buyerA, a], [buyerB, b]]
    const outcomes = await Promise.all(contenders.map(([api, payload]) => post(api, '/orders', payload)))
    assert.deepEqual(outcomes.map(row => row.status).sort(), [200,409])
    const winnerIndex = outcomes.findIndex(row => row.status === 200)
    const [winner, inputOrder] = contenders[winnerIndex]
    const [loser] = contenders[1 - winnerIndex]
    const { id } = outcomes[winnerIndex].data
    assert.deepEqual(await expectStatus(post(winner, '/orders', inputOrder), 200), { id })
    await expectStatus(post(winner, '/orders', { ...inputOrder, notes: 'Different payload' }), 409)
    await expectStatus(loser('/orders/' + id), 404)
    assert.equal((await expectStatus(visitor('/products/' + garment.id), 200)).stock, 0)
    const held = await expectStatus(visitor('/products/' + garment.id), 200)
    assert.deepEqual([held.physical_stock, held.reserved_stock, held.stock], [1,1,0])
    await expectStatus(post(loser, '/quote', cart), 409)
    await expectStatus(patch(owner, '/owner/inventory/' + garment.id, { delta: -1 }), 409)
    const receipt = await expectStatus(winner('/orders/' + id), 200)
    assert.equal(receipt.status, 'pending')
    assert.equal(receipt.simulated_payment_confirmed_at, null)
    assert.equal(receipt.simulated_payment_acknowledged_at, null)
    assert.equal(receipt.total, 24125)
    assert.equal(receipt.payment_status, 'unpaid')
    assert.equal(receipt.phone, '+639171234567')
    assert.equal(receipt.code, null)
    assert.equal(receipt.items[0].name, edited.name)
    await expectStatus(transition(owner, id, 'complete', { code: '0'.repeat(24), confirmed: true }), 409)
    await expectStatus(transition(winner, id, 'approve'), 403)
    await expectStatus(transition(owner, id, 'approve'), 409)
    await expectStatus(acknowledge(loser, id), 404)
    await expectStatus(acknowledge(owner, id), 403)
    await expectStatus(acknowledge(winner, id), 200)
    const acknowledged = await expectStatus(winner('/orders/' + id), 200)
    await expectStatus(acknowledge(winner, id), 200)
    assert.equal((await expectStatus(winner('/orders/' + id), 200)).simulated_payment_acknowledged_at, acknowledged.simulated_payment_acknowledged_at)
    assert.equal(acknowledged.simulated_payment_confirmed_at, null)

    // Fail the final sales write after payment and stock changes have executed.
    await admin.query("ALTER TABLE sales_transactions ADD CONSTRAINT integration_reject_sale CHECK (order_id <> '" + id + "') NOT VALID")
    try {
      const failed = await expectStatus(transition(owner, id, 'approve'), 500)
      assert.equal(failed.error, 'The request failed. Try again.')
      const after = await expectStatus(visitor('/products/' + garment.id), 200)
      assert.deepEqual([after.physical_stock, after.reserved_stock, after.stock], [1,1,0])
      const pending = await expectStatus(winner('/orders/' + id), 200)
      assert.equal(pending.status, 'pending')
      assert.equal(pending.simulated_payment_confirmed_at, null)
      assert.equal((await admin.query('SELECT 1 FROM sales_transactions WHERE order_id=$1', [id])).rowCount, 0)
    } finally {
      await admin.query('ALTER TABLE sales_transactions DROP CONSTRAINT integration_reject_sale')
    }

    const confirmations = await Promise.all([transition(owner, id, 'approve'), transition(owner, id, 'approve')])
    assert.deepEqual(confirmations.map(row => row.status).sort(), [200,409])
    const confirmed = await expectStatus(winner('/orders/' + id), 200)
    assert.equal(confirmed.status, 'confirmed')
    assert.ok(confirmed.simulated_payment_confirmed_at)
    assert.equal(confirmed.payment_status, 'unpaid')
    assert.equal(confirmed.code, null)
    const finalized = await expectStatus(visitor('/products/' + garment.id), 200)
    assert.deepEqual([finalized.physical_stock, finalized.reserved_stock, finalized.stock], [0,0,0])
    assert.deepEqual((await admin.query('SELECT total_amount,reversed_at FROM sales_transactions WHERE order_id=$1', [id])).rows,
      [{ total_amount: 24125, reversed_at: null }])
    await expectStatus(transition(owner, id, 'ready'), 409)
    await expectStatus(transition(owner, id, 'prepare'), 200)
    await expectStatus(transition(owner, id, 'ready'), 200)
    const { code } = await expectStatus(winner('/orders/' + id), 200)
    assert.match(code, /^[A-F0-9]{24}$/)
    await expectStatus(post(owner, '/owner/pickup/lookup', { code: '0'.repeat(24) }), 404)
    assert.equal((await expectStatus(post(owner, '/owner/pickup/lookup', { code }), 200)).id, id)
    await expectStatus(transition(owner, id, 'complete', { code, confirmed: false }), 400)

    const otherCart = [{ id: second.id, quantity: 1 }]
    const otherQuote = await expectStatus(post(loser, '/quote', otherCart), 200)
    for (const action of ['cancel', 'reject', 'expire']) {
      const heldOrder = await expectStatus(post(loser, '/orders', quoted(otherCart, otherQuote)), 200)
      if (action === 'expire') {
        await admin.query("UPDATE orders SET reservation_expires_at=now()-interval '1 second' WHERE id=$1", [heldOrder.id])
        await expectStatus(transition(owner, heldOrder.id, 'approve'), 409)
      } else {
        await expectStatus(transition(owner, heldOrder.id, action), 200)
        await expectStatus(transition(owner, heldOrder.id, action), 409)
      }
      const released = await expectStatus(visitor('/products/' + second.id), 200)
      assert.deepEqual([released.physical_stock, released.reserved_stock, released.stock], [1,0,1])
      assert.equal((await expectStatus(loser('/orders/' + heldOrder.id), 200)).status,
        { cancel: 'cancelled', reject: 'rejected', expire: 'expired' }[action])
      assert.equal((await admin.query('SELECT 1 FROM sales_transactions WHERE order_id=$1', [heldOrder.id])).rowCount, 0)
    }
    const other = await expectStatus(post(loser, '/orders', quoted(otherCart, otherQuote)), 200)
    await expectStatus(acknowledge(loser, other.id), 200)
    await expectStatus(transition(owner, other.id, 'approve'), 200)
    await expectStatus(transition(owner, other.id, 'prepare'), 200)
    await expectStatus(transition(owner, other.id, 'ready'), 200)
    const otherCode = (await expectStatus(loser('/orders/' + other.id), 200)).code
    await expectStatus(transition(owner, other.id, 'complete', { code, confirmed: true }), 409)
    await expectStatus(transition(owner, id, 'complete', { code, confirmed: true }), 200)
    await expectStatus(transition(owner, id, 'complete', { code, confirmed: true }), 409)
    assert.equal((await expectStatus(visitor('/products/' + garment.id), 200)).stock, 0)
    const saved = await expectStatus(post(owner, '/owner/reports', {}), 201)
    assert.ok(saved.sales.count >= 2)
    assert.equal(saved.inventory.available_units, saved.inventory.physical_units - saved.inventory.reserved_units)
    await expectStatus(loser('/owner/reports/saved/' + saved.id), 403)
    const cancellation = await Promise.all([transition(owner, other.id, 'cancel'), transition(owner, other.id, 'cancel')])
    assert.deepEqual(cancellation.map(row => row.status).sort(), [200,409])
    await expectStatus(post(owner, '/owner/pickup/lookup', { code: otherCode }), 404)
    const revised = await expectStatus(owner('/owner/reports'), 200)
    assert.equal(revised.sales.count, saved.sales.count - 1)
    assert.equal(revised.sales.reversed_count, saved.sales.reversed_count + 1)
    assert.equal(Number(revised.sales.reversed_value), Number(saved.sales.reversed_value) + 24125)
    assert.deepEqual(await expectStatus(owner('/owner/reports/saved/' + saved.id), 200), saved)
    assert.ok((await expectStatus(owner('/owner/reports/saved'), 200)).some(report => report.id === saved.id))
    assert.equal((await expectStatus(visitor('/products/' + second.id), 200)).stock, 1)
    assert.equal((await expectStatus(loser('/orders/' + other.id), 200)).code, null)
    const retryQuote = await expectStatus(post(loser, '/quote', otherCart), 200)
    const raceOrder = await expectStatus(post(loser, '/orders', quoted(otherCart, retryQuote)), 200)
    await expectStatus(acknowledge(loser, raceOrder.id), 200)
    await expectStatus(transition(owner, raceOrder.id, 'approve'), 200)
    await expectStatus(transition(owner, raceOrder.id, 'prepare'), 200)
    await expectStatus(transition(owner, raceOrder.id, 'ready'), 200)
    const raceCode = (await expectStatus(loser('/orders/' + raceOrder.id), 200)).code
    const race = await Promise.all([
      transition(owner, raceOrder.id, 'complete', { code: raceCode, confirmed: true }),
      transition(owner, raceOrder.id, 'cancel')
    ])
    assert.deepEqual(race.map(result => result.status).sort(), [200,409])
    assert.equal((await expectStatus(visitor('/products/' + second.id), 200)).stock, race[0].status === 200 ? 0 : 1)
    await expectStatus(post(owner, '/owner/pickup/lookup', { code: raceCode }), 404)
    assert.ok((await expectStatus(owner('/owner/reports?status=completed'), 200)).orders[0].count >= 1)
    assert.ok((await expectStatus(owner('/owner/customers'), 200)).some(customer => customer.email === email))
  } finally {
    await admin.end()
    for (const product of publishedFixtures) {
      await patch(owner, '/owner/products/' + product.id, listingForm({ ...product, status: 'archived' }, {}))
    }
  }
})

const refreshCatalog = () => promisify(execFile)(process.execPath, ['db/refresh-catalog.mjs'])

test('single-piece listings, distinct-item checkout, exactly-once restoration and idempotent catalog refresh', async () => {
  const owner = client(), visitor = client(), buyerA = client(), buyerB = client()
  const admin = makePool(process.env.DATABASE_ADMIN_URL)
  const fixtures = []
  try {
    await expectStatus(post(owner, '/login', { email: process.env.DEMO_OWNER_EMAIL, password: process.env.DEMO_OWNER_PASSWORD }), 200)
    for (const buyer of [buyerA, buyerB]) {
      await expectStatus(post(buyer, '/register', { name: 'Single piece buyer', email: 'piece-' + randomUUID() + '@nook.test', password: randomUUID() }), 200)
    }
    const category = await expectStatus(post(owner, '/owner/categories', { name: 'API-' + randomUUID().slice(0, 8) }), 200)
    for (const stock of [0, 2, 1000]) {
      const rejected = await expectStatus(post(owner, '/owner/products', listingForm({ ...fields(category.id), stock, identical: 'yes' }, { front: sampleFront, back: sampleBack })), 400)
      assert.match(rejected.fields.stock, /one garment/)
    }
    await assert.rejects(admin.query(
      "INSERT INTO products(sku,name,category_id,brand,size,color,condition,measurements,description,flaws,price,stock,front,back,status) VALUES($1,'Direct insert',$2,'','M','Black','Good','','Fixture','None',100,2,'/f.webp','/b.webp','draft')",
      ['DB-' + randomUUID(), category.id]), { code: '23514' })
    async function piece() {
      const { stock: _stock, ...input } = fields(category.id)
      const product = await expectStatus(post(owner, '/owner/products', listingForm(input, { front: sampleFront, back: sampleBack })), 201)
      fixtures.push(product)
      return product
    }
    const [a, b, c] = [await piece(), await piece(), await piece()]
    assert.deepEqual([a.physical_stock, a.reserved_stock, a.stock], [1, 0, 1])
    await expectStatus(patch(owner, '/owner/inventory/' + a.id, { delta: 2 }), 400)
    await expectStatus(patch(owner, '/owner/inventory/' + a.id, { delta: 1 }), 409)
    await expectStatus(patch(owner, '/owner/inventory/' + a.id, { delta: -1 }), 200)
    await expectStatus(patch(owner, '/owner/inventory/' + a.id, { delta: 1 }), 200)
    const stocks = async (...products) => Promise.all(products.map(async product => {
      const row = await expectStatus(visitor('/products/' + product.id), 200)
      return [row.physical_stock, row.reserved_stock, row.stock]
    }))
    assert.deepEqual(await stocks(a), [[1, 0, 1]])

    const one = [{ id: a.id, quantity: 1 }]
    await expectStatus(post(buyerA, '/quote', [{ id: a.id, quantity: 2 }]), 400)
    const oneQuote = await expectStatus(post(buyerA, '/quote', one), 200)
    await expectStatus(post(buyerA, '/orders', { ...quoted(one, oneQuote), lines: [{ id: a.id, quantity: 2 }] }), 400)
    assert.deepEqual(await stocks(a), [[1, 0, 1]])

    // Overlapping distinct-item carts compete for b. Exactly one whole order reserves.
    const ab = [{ id: a.id, quantity: 1 }, { id: b.id, quantity: 1 }]
    const bc = [{ id: b.id, quantity: 1 }, { id: c.id, quantity: 1 }]
    const abQuote = await expectStatus(post(buyerA, '/quote', ab), 200)
    const bcQuote = await expectStatus(post(buyerB, '/quote', bc), 200)
    assert.equal(abQuote.total, 2 * 24125)
    const race = await Promise.all([post(buyerA, '/orders', quoted(ab, abQuote)), post(buyerB, '/orders', quoted(bc, bcQuote))])
    assert.deepEqual(race.map(row => row.status).sort(), [200, 409])
    const aWon = race[0].status === 200
    const [winner, other] = aWon ? [buyerA, buyerB] : [buyerB, buyerA]
    const orderId = race[aWon ? 0 : 1].data.id
    assert.deepEqual(await stocks(a, b, c), aWon ? [[1, 1, 0], [1, 1, 0], [1, 0, 1]] : [[1, 0, 1], [1, 1, 0], [1, 1, 0]])
    const reserved = aWon ? [a, b] : [b, c]
    const order = await expectStatus(winner('/orders/' + orderId), 200)
    assert.deepEqual(order.items.map(item => item.quantity), [1, 1])

    await expectStatus(acknowledge(winner, orderId), 200)
    await expectStatus(transition(owner, orderId, 'approve'), 200)
    assert.deepEqual(await stocks(...reserved), [[0, 0, 0], [0, 0, 0]])
    const cancels = await Promise.all([transition(owner, orderId, 'cancel'), transition(owner, orderId, 'cancel')])
    assert.deepEqual(cancels.map(row => row.status).sort(), [200, 409])
    assert.deepEqual(await stocks(a, b, c), [[1, 0, 1], [1, 0, 1], [1, 0, 1]])
    for (const product of reserved) await expectStatus(patch(owner, '/owner/inventory/' + product.id, { delta: 1 }), 409)
    assert.equal((await admin.query('SELECT 1 FROM sales_transactions WHERE order_id=$1 AND reversed_at IS NOT NULL', [orderId])).rowCount, 1)

    // A completed sale keeps the garment sold out and cannot be cancelled back into stock.
    const sold = [{ id: c.id, quantity: 1 }]
    const soldOrder = await expectStatus(post(other, '/orders', quoted(sold, await expectStatus(post(other, '/quote', sold), 200))), 200)
    await expectStatus(acknowledge(other, soldOrder.id), 200)
    for (const action of ['approve', 'prepare', 'ready']) await expectStatus(transition(owner, soldOrder.id, action), 200)
    const { code } = await expectStatus(other('/orders/' + soldOrder.id), 200)
    await expectStatus(transition(owner, soldOrder.id, 'complete', { code, confirmed: true }), 200)
    await expectStatus(transition(owner, soldOrder.id, 'cancel'), 409)
    await expectStatus(patch(owner, '/owner/inventory/' + c.id, { delta: -1 }), 409)
    assert.deepEqual(await stocks(c), [[0, 0, 0]])

    // Refreshing the demo catalog twice neither duplicates nor restocks listings, and uploads stay served.
    const demo = (await admin.query("SELECT id FROM products WHERE sku LIKE 'DEMO-%' AND stock=1 ORDER BY id LIMIT 1")).rows[0]
    if (demo) await expectStatus(patch(owner, '/owner/inventory/' + demo.id, { delta: -1 }), 200)
    const catalog = () => admin.query('SELECT id,sku,name,stock,front,back,details,status FROM products ORDER BY id').then(result => result.rows)
    const before = await catalog()
    await refreshCatalog()
    await refreshCatalog()
    assert.deepEqual(await catalog(), before)
    if (demo) {
      assert.equal(before.find(row => row.id === demo.id).stock, 0)
      await expectStatus(patch(owner, '/owner/inventory/' + demo.id, { delta: 1 }), 200)
    }
    for (const path of [a.front, a.back]) {
      const image = await fetch(base + path)
      assert.equal(image.status, 200)
      assert.equal(image.headers.get('content-type'), 'image/webp')
    }
  } finally {
    await admin.end()
    for (const product of fixtures) {
      await patch(owner, '/owner/products/' + product.id, listingForm({ ...product, status: 'archived' }, {}))
    }
  }
})
