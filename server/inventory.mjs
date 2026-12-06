import { transaction } from './db.mjs'
import { HttpError } from './domain.mjs'

export const availableStock = 'i.available_quantity AS stock, i.quantity_on_hand AS physical_stock, i.reserved_quantity AS reserved_stock'

export async function lockProducts(db, ids) {
  await db.query('SELECT id FROM products WHERE id=ANY($1) ORDER BY id FOR UPDATE', [ids])
}

export async function adjustInventory(pool, id, { delta, identical }) {
  return transaction(pool, async db => {
    await lockProducts(db, [id])
    const { rows: [inventory] } = await db.query('SELECT * FROM inventory WHERE product_id=$1', [id])
    const quantity = inventory ? inventory.quantity_on_hand + delta : -1
    if (!inventory || quantity < inventory.reserved_quantity || quantity > 1000 ||
        (delta > 0 && quantity > 1 && !identical)) {
      throw new HttpError(409, 'Check the stock adjustment.', { fields: {
        delta: 'Physical stock must cover existing reservations and stay between 0 and 1000. Confirm that pieces are identical when adding more than one.'
      } })
    }
    await db.query('UPDATE products SET stock=$1 WHERE id=$2', [quantity, id])
    return { ...inventory, quantity_on_hand: quantity, available_quantity: quantity - inventory.reserved_quantity }
  })
}

export async function closeReservations(db, orderId, disposition) {
  const { rows } = await db.query(
    'UPDATE inventory_reservations SET disposition=$2,closed_at=now() WHERE order_id=$1 AND closed_at IS NULL RETURNING product_id,quantity',
    [orderId, disposition]
  )
  return rows
}

export async function finalizeReservations(db, orderId) {
  const { rows: items } = await db.query('SELECT product_id,quantity FROM order_items WHERE order_id=$1 ORDER BY product_id', [orderId])
  await lockProducts(db, items.map(item => item.product_id))
  const reservations = await closeReservations(db, orderId, 'finalized')
  if (reservations.length !== items.length || !items.length) throw new Error('Incomplete order reservation')
  for (const item of items) {
    if (!reservations.some(row => row.product_id === item.product_id && row.quantity === item.quantity)) {
      throw new Error('Order reservation quantity mismatch')
    }
    await db.query('UPDATE products SET stock=stock-$1 WHERE id=$2', [item.quantity, item.product_id])
  }
}

export async function restoreFinalizedStock(db, orderId) {
  const { rows } = await db.query('SELECT product_id,quantity FROM order_items WHERE order_id=$1 ORDER BY product_id', [orderId])
  await lockProducts(db, rows.map(row => row.product_id))
  for (const row of rows) {
    await db.query('UPDATE products SET stock=stock+$1 WHERE id=$2', [row.quantity, row.product_id])
  }
}

export async function expireReservations(db) {
  await db.query(`
    WITH due AS (
      SELECT id FROM orders WHERE status='pending' AND reservation_expires_at <= now()
      ORDER BY reservation_expires_at, id LIMIT 100 FOR UPDATE SKIP LOCKED
    ), expired AS (
      UPDATE orders o SET status='expired' FROM due WHERE o.id=due.id RETURNING o.id
    ), released AS (
      UPDATE inventory_reservations r SET closed_at=now(),disposition='released'
      FROM expired e WHERE r.order_id=e.id AND r.closed_at IS NULL
    )
    INSERT INTO order_events(order_id,actor_id,status) SELECT id,NULL,'expired' FROM expired
  `)
}
