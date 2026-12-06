import { makePool } from '../server/db.mjs'
import { acknowledgeSimulatedPayment, changeOrder, createOrder, priceCart } from '../server/orders.mjs'

export async function seedExamples(pool, customerEmail, ownerEmail) {
  if (!customerEmail || !ownerEmail) return
  const { rows: [customer] } = await pool.query("SELECT id,name FROM users WHERE email=$1 AND role='customer'", [customerEmail.toLowerCase()])
  const { rows: [owner] } = await pool.query("SELECT id FROM users WHERE email=$1 AND role='owner'", [ownerEmail.toLowerCase()])
  if (!customer || !owner) return
  const examples = [
    { sku: 'NO-011', key: 'a17303b3-d176-4057-a7bc-96a9d4605191', actions: [] },
    { sku: 'NO-012', key: 'f2bb4bf8-f01a-4582-84e6-45f6e5169318', actions: ['approve', 'prepare', 'ready'] }
  ]
  for (const { sku, key, actions } of examples) {
    const existing = await pool.query('SELECT id FROM orders WHERE user_id=$1 AND request_key=$2', [customer.id, key])
    if (existing.rowCount) continue
    const { rows: [product] } = await pool.query("SELECT p.id FROM products p JOIN inventory i ON i.product_id=p.id WHERE sku=$1 AND status='published' AND i.available_quantity>0", [sku])
    if (!product) continue
    const lines = [{ id: product.id, quantity: 1 }]
    const { quote } = await priceCart(pool, lines)
    const order = await createOrder(pool, customer, {
      lines, quote, key, acknowledged: true, contact: customer.name, phone: '09000000000', notes: 'Seeded demo order'
    })
    if (actions.length) await acknowledgeSimulatedPayment(pool, order.id, customer.id)
    for (const action of actions) await changeOrder(pool, order.id, owner, action)
  }
}

if (process.argv[1] && process.argv[1].endsWith('seed-examples.mjs')) {
  const pool = makePool(process.env.DATABASE_URL)
  try { await seedExamples(pool, process.env.DEMO_CUSTOMER_EMAIL, process.env.DEMO_OWNER_EMAIL) }
  finally { await pool.end() }
}
