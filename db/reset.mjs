import { makePool, transaction } from '../server/db.mjs'

const admin = new URL(process.env.DATABASE_ADMIN_URL || 'invalid:')
const runtime = new URL(process.env.DATABASE_URL || 'invalid:')
const local = new Set(['localhost', '127.0.0.1', '[::1]'])
if (process.argv[2] !== 'RESET' || ![runtime, admin].every(url => local.has(url.hostname) && url.pathname === '/nook') ||
    admin.port !== runtime.port || admin.hostname !== runtime.hostname) {
  throw new Error('Reset requires RESET confirmation and matching local nook database URLs.')
}
const pool = makePool(admin.href)
try {
  await transaction(pool, client => client.query(
    'TRUNCATE reports,sales_transactions,payments,inventory_reservations,order_events,pickup_codes,order_items,orders,sessions,products,categories,users RESTART IDENTITY'
  ))
  console.log('Local database records reset. Uploaded image files were retained.')
} finally {
  await pool.end()
}
