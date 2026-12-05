import { randomBytes, randomUUID } from 'node:crypto'
import { transaction } from './db.mjs'
import { digest, HttpError, pickupLocation, quoteFor } from './domain.mjs'

export async function priceCart(db, lines, lock = false) {
  const ids = lines.map(line => line.id)
  const { rows } = await db.query('SELECT * FROM products WHERE id = ANY($1) ORDER BY id' + (lock ? ' FOR UPDATE' : ''), [ids])
  return quoteFor(lines, rows)
}

export async function createOrder(pool, user, request) {
  const lines = [...request.lines].sort((a, b) => a.id - b.id)
  const hash = digest(JSON.stringify({ ...request, lines }))
  return transaction(pool, async db => {
    // The customer row serializes requests sharing a customer's idempotency namespace.
    await db.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [user.id])
    const previous = await db.query('SELECT id,request_hash FROM orders WHERE user_id=$1 AND request_key=$2', [user.id, request.key])
    if (previous.rowCount) {
      if (previous.rows[0].request_hash !== hash) throw new HttpError(409, 'Checkout key already used for a different request.')
      return { id: previous.rows[0].id }
    }
    const quote = await priceCart(db, lines, true)
    if (quote.quote !== request.quote) throw new HttpError(409, 'Listing details changed. Refresh the quote.', { code: 'QUOTE_CHANGED' })
    const orderId = randomUUID()
    await db.query(
      'INSERT INTO orders(id,user_id,request_key,request_hash,total,contact,phone,notes,pickup_location) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [orderId, user.id, request.key, hash, quote.total, request.contact, request.phone, request.notes, pickupLocation])
    for (const row of quote.rows) {
      await db.query('UPDATE products SET stock=stock-$1 WHERE id=$2', [row.quantity, row.id])
      await db.query('INSERT INTO order_items VALUES($1,$2,$3,$4)', [orderId, row.id, row, row.quantity])
    }
    await record(db, orderId, user.id, 'pending')
    return { id: orderId }
  })
}

async function record(db, orderId, actor, status) {
  await db.query('INSERT INTO order_events(order_id,actor_id,status) VALUES($1,$2,$3)', [orderId, actor, status])
}

export async function changeOrder(pool, orderId, actor, action, code) {
  return transaction(pool, async db => {
    const { rows: [order] } = await db.query('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [orderId])
    if (!order) throw new HttpError(404, 'Order not found.')
    const allowed = {
      approve: ['pending'], ready: ['preparing'], complete: ['ready_for_pickup'],
      cancel: ['pending', 'preparing', 'ready_for_pickup']
    }
    if (!allowed[action].includes(order.status)) throw new HttpError(409, 'This action is unavailable for the current order status.')
    const next = { approve: 'preparing', ready: 'ready_for_pickup', complete: 'completed', cancel: 'cancelled' }[action]
    if (action === 'ready') {
      await db.query('INSERT INTO pickup_codes(order_id,code) VALUES($1,$2)', [orderId, randomBytes(12).toString('hex').toUpperCase()])
    }
    if (action === 'complete' || action === 'cancel') {
      const { rows: [pickup] } = await db.query('SELECT code,invalidated_at FROM pickup_codes WHERE order_id=$1 FOR UPDATE', [orderId])
      if (action === 'complete' && (!pickup || pickup.invalidated_at || pickup.code !== code)) throw new HttpError(409, 'Pickup code does not match an active code for this order.')
      await db.query('UPDATE pickup_codes SET invalidated_at=now() WHERE order_id=$1', [orderId])
    }
    if (action === 'cancel') {
      const { rows } = await db.query('SELECT product_id,quantity FROM order_items WHERE order_id=$1 ORDER BY product_id', [orderId])
      for (const row of rows) await db.query('UPDATE products SET stock=stock+$1 WHERE id=$2', [row.quantity, row.product_id])
    }
    await db.query('UPDATE orders SET status=$1 WHERE id=$2', [next, orderId])
    await record(db, orderId, actor.id, next)
    return { status: next }
  })
}
