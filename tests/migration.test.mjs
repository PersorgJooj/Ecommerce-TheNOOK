import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promisify } from 'node:util'
import { test } from 'node:test'
import { makePool, transaction } from '../server/db.mjs'
import { adjustInventory } from '../server/inventory.mjs'
import { changeOrder } from '../server/orders.mjs'

const exec = promisify(execFile)

test('upgrade a disposable 001.sql demo copy without fabricating payment or stock history', async () => {
  const adminUrl = process.env.TEST_LEGACY_ADMIN_URL
  const appUrl = process.env.TEST_LEGACY_APP_URL
  assert.ok(adminUrl && appUrl, 'Set TEST_LEGACY_ADMIN_URL and TEST_LEGACY_APP_URL to a disposable copy.')
  assert.equal(new URL(adminUrl).pathname, new URL(appUrl).pathname)
  assert.notEqual(adminUrl, process.env.DATABASE_ADMIN_URL, 'Use a separate database from your normal demo.')
  const admin = makePool(adminUrl)
  const app = makePool(appUrl)
  const migrate = () => exec(process.execPath, ['db/migrate.mjs'], {
    env: { ...process.env, DATABASE_ADMIN_URL: adminUrl, DATABASE_URL: appUrl }
  })
  async function snapshot() {
    const preserved = {}
    for (const table of ['users','products','categories','orders','order_items','pickup_codes','order_events','sessions']) {
      const { rows } = await admin.query(`SELECT to_jsonb(t) AS row FROM ${table} t ORDER BY to_jsonb(t)`)
      preserved[table] = rows.map(({ row }) => {
        delete row.legacy_stock_deducted
        delete row.reservation_expires_at
        return row
      })
    }
    return preserved
  }
  try {
    assert.deepEqual((await admin.query('SELECT filename FROM schema_migrations ORDER BY filename')).rows, [{ filename: '001.sql' }])
    const { rows: [owner] } = await admin.query("SELECT id FROM users WHERE role='owner' ORDER BY id LIMIT 1")
    const { rows: [customer] } = await admin.query("SELECT id FROM users WHERE role='customer' ORDER BY id LIMIT 1")
    assert.ok(owner && customer, 'Seed both roles before copying the old demo database.')
    const fixtures = await transaction(admin, async db => {
      const { rows } = await db.query("SELECT id,stock FROM products WHERE status='published' AND stock>=1 ORDER BY id LIMIT 3 FOR UPDATE")
      assert.equal(rows.length, 3)
      // The third fixture is a legacy multi-piece listing: five units, two sold in one order line.
      await db.query('UPDATE products SET stock=5 WHERE id=$1', [rows[2].id])
      rows[2].stock = 5
      for (const [index, product] of rows.entries()) {
        product.quantity = index === 2 ? 2 : 1
        product.orderId = randomUUID()
        await db.query("INSERT INTO orders(id,user_id,request_key,request_hash,total,contact,phone,notes,pickup_location) VALUES($1,$2,$3,'fixture',100,'Legacy fixture','09171234567','','Demo counter')",
          [product.orderId, customer.id, randomUUID()])
        await db.query("INSERT INTO order_items VALUES($1,$2,'{}',$3)", [product.orderId, product.id, product.quantity])
        await db.query('UPDATE products SET stock=stock-$2 WHERE id=$1', [product.id, product.quantity])
      }
      return rows
    })
    const before = await snapshot()
    await migrate()
    await migrate()
    assert.deepEqual(await snapshot(), before)
    assert.equal((await admin.query('SELECT 1 FROM orders WHERE NOT legacy_stock_deducted OR reservation_expires_at IS NOT NULL')).rowCount, 0)
    for (const table of ['payments','inventory_reservations','sales_transactions']) {
      assert.equal((await admin.query('SELECT 1 FROM ' + table)).rowCount, 0)
    }
    const [toApprove, toCancel, multiPiece] = fixtures
    // The single-piece rules apply to new rows only; legacy quantities and stock stay as recorded.
    assert.equal((await admin.query('SELECT stock FROM products WHERE id=$1', [multiPiece.id])).rows[0].stock, 3)
    await assert.rejects(admin.query("INSERT INTO order_items VALUES($1,$2,'{}',2)", [toApprove.orderId, multiPiece.id]), { code: '23514' })
    await changeOrder(app, toApprove.orderId, owner, 'approve')
    await changeOrder(app, toCancel.orderId, owner, 'cancel')
    await Promise.allSettled([
      changeOrder(app, multiPiece.orderId, owner, 'cancel'), changeOrder(app, multiPiece.orderId, owner, 'cancel')
    ]).then(results => assert.deepEqual(results.map(result => result.status).sort(), ['fulfilled', 'rejected']))
    await assert.rejects(changeOrder(app, toApprove.orderId, owner, 'approve'), { status: 409 })
    await assert.rejects(changeOrder(app, toCancel.orderId, owner, 'cancel'), { status: 409 })
    const { rows } = await admin.query('SELECT id,stock FROM products WHERE id=ANY($1) ORDER BY id', [fixtures.map(item => item.id)])
    assert.deepEqual(rows, [
      { id: toApprove.id, stock: toApprove.stock - 1 }, { id: toCancel.id, stock: toCancel.stock }, { id: multiPiece.id, stock: 5 }
    ])
    assert.deepEqual((await admin.query('SELECT order_id FROM sales_transactions')).rows, [{ order_id: toApprove.orderId }])
    // Legacy stock above one may decrease but never increase.
    await assert.rejects(adjustInventory(app, multiPiece.id, { delta: 1 }), { status: 409 })
    await adjustInventory(app, multiPiece.id, { delta: -1 })
    assert.equal((await admin.query('SELECT stock FROM products WHERE id=$1', [multiPiece.id])).rows[0].stock, 4)
  } finally {
    await Promise.all([admin.end(), app.end()])
  }
})
