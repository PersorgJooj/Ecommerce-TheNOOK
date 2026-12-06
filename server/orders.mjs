import { randomBytes, randomUUID } from 'node:crypto'
import { transaction } from './db.mjs'
import { availableStock, closeReservations, expireReservations, finalizeReservations, lockProducts, restoreFinalizedStock } from './inventory.mjs'
import { digest, HttpError, pickupLocation, quoteFor } from './domain.mjs'

export async function priceCart(db, lines, lock = false) {
  const ids = lines.map(line => line.id)
  if (lock) await lockProducts(db, ids)
  const { rows } = await db.query(
    'SELECT p.*, ' + availableStock + ' FROM products p JOIN inventory i ON i.product_id=p.id WHERE p.id=ANY($1)', [ids]
  )
  return quoteFor(lines, rows)
}

export async function createOrder(pool, user, request) {
  const lines = [...request.lines].sort((a, b) => a.id - b.id)
  const hash = digest(JSON.stringify({ ...request, lines }))
  await expireReservations(pool)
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
      'INSERT INTO orders(id,user_id,request_key,request_hash,total,contact,phone,notes,pickup_location,reservation_expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,now()+interval \'30 minutes\')',
      [orderId, user.id, request.key, hash, quote.total, request.contact, request.phone, request.notes, pickupLocation])
    for (const row of quote.rows) {
      await db.query('INSERT INTO order_items VALUES($1,$2,$3,$4)', [orderId, row.id, row, row.quantity])
      await db.query('INSERT INTO inventory_reservations(order_id,product_id,quantity) VALUES($1,$2,$3)', [orderId, row.id, row.quantity])
    }
    await db.query('INSERT INTO payments(order_id,amount) VALUES($1,$2)', [orderId, quote.total])
    await record(db, orderId, user.id, 'pending')
    return { id: orderId }
  })
}

export async function acknowledgeSimulatedPayment(pool, orderId, customerId) {
  await expireReservations(pool)
  return transaction(pool, async db => {
    const { rows: [order] } = await db.query(
      'SELECT status,reservation_expires_at > clock_timestamp() AS active FROM orders WHERE id=$1 AND user_id=$2 FOR UPDATE',
      [orderId, customerId]
    )
    if (!order) throw new HttpError(404, 'Order not found.')
    if (order.status !== 'pending' || !order.active) throw new HttpError(409, 'This order no longer accepts simulated payment acknowledgement.')
    await db.query('UPDATE payments SET acknowledged_at=COALESCE(acknowledged_at,now()) WHERE order_id=$1', [orderId])
  })
}

async function record(db, orderId, actor, status) {
  await db.query('INSERT INTO order_events(order_id,actor_id,status) VALUES($1,$2,$3)', [orderId, actor, status])
}

export async function changeOrder(pool, orderId, actor, action, code) {
  await expireReservations(pool)
  return transaction(pool, async db => {
    const { rows: [order] } = await db.query(
      'SELECT status,total,legacy_stock_deducted,reservation_expires_at FROM orders WHERE id=$1 FOR UPDATE', [orderId]
    )
    if (!order) throw new HttpError(404, 'Order not found.')
    const allowed = {
      approve: ['pending'], prepare: ['confirmed'], ready: ['preparing'], complete: ['ready_for_pickup'],
      cancel: ['pending', 'confirmed', 'preparing', 'ready_for_pickup'], reject: ['pending']
    }
    if (!allowed[action].includes(order.status)) throw new HttpError(409, 'This action is unavailable for the current order status.')
    const next = {
      approve: 'confirmed', prepare: 'preparing', ready: 'ready_for_pickup',
      complete: 'completed', cancel: 'cancelled', reject: 'rejected'
    }[action]
    if (action === 'approve') {
      const { rows: [valid] } = await db.query(
        'SELECT $1::timestamptz IS NULL OR $1 > clock_timestamp() AS valid', [order.reservation_expires_at]
      )
      if (!valid.valid) throw new HttpError(409, 'The reservation has expired. Refresh the orders list.')
      if (!order.legacy_stock_deducted) {
        const acknowledged = await db.query('SELECT 1 FROM payments WHERE order_id=$1 AND acknowledged_at IS NOT NULL', [orderId])
        if (!acknowledged.rowCount) throw new HttpError(409, 'The customer has not acknowledged the simulated QR step.')
        await finalizeReservations(db, orderId)
      }
      await recordSimulatedPayment(db, orderId, actor.id, order.total)
    }
    if (action === 'ready') {
      await db.query('INSERT INTO pickup_codes(order_id,code) VALUES($1,$2)', [orderId, randomBytes(12).toString('hex').toUpperCase()])
    }
    if (action === 'complete' || action === 'cancel') {
      const { rows: [pickup] } = await db.query('SELECT code,invalidated_at FROM pickup_codes WHERE order_id=$1 FOR UPDATE', [orderId])
      if (action === 'complete' && (!pickup || pickup.invalidated_at || pickup.code !== code)) throw new HttpError(409, 'Pickup code does not match an active code for this order.')
      await db.query('UPDATE pickup_codes SET invalidated_at=now() WHERE order_id=$1', [orderId])
    }
    if (action === 'cancel' || action === 'reject') {
      if (order.legacy_stock_deducted || order.status !== 'pending') {
        await restoreFinalizedStock(db, orderId)
        await db.query('UPDATE sales_transactions SET reversed_at=now() WHERE order_id=$1 AND reversed_at IS NULL', [orderId])
      } else {
        await closeReservations(db, orderId, 'released')
      }
    }
    await db.query('UPDATE orders SET status=$1 WHERE id=$2', [next, orderId])
    await record(db, orderId, actor.id, next)
    return { status: next }
  })
}

async function recordSimulatedPayment(db, orderId, ownerId, amount) {
  const confirmed = await db.query(
    `INSERT INTO payments(order_id,amount,confirmed_at,confirmed_by) VALUES($1,$2,now(),$3)
     ON CONFLICT(order_id) DO UPDATE SET confirmed_at=EXCLUDED.confirmed_at,confirmed_by=EXCLUDED.confirmed_by
     WHERE payments.confirmed_at IS NULL`, [orderId, amount, ownerId]
  )
  if (confirmed.rowCount !== 1) throw new HttpError(409, 'Simulated payment was already confirmed.')
  await db.query('INSERT INTO sales_transactions(order_id,total_amount) VALUES($1,$2)', [orderId, amount])
}
