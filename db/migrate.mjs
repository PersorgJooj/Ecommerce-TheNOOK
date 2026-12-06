import { readFile, readdir } from 'node:fs/promises'
import { makePool, transaction } from '../server/db.mjs'

const pool = makePool(process.env.DATABASE_ADMIN_URL)
try {
  await transaction(pool, async db => {
    await db.query('SELECT pg_advisory_xact_lock(510029)')
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (filename text PRIMARY KEY)')
    const directory = new URL('./', import.meta.url)
    const files = (await readdir(directory)).filter(file => /^\d+\.sql$/.test(file)).sort()
    for (const file of files) {
      const applied = await db.query('SELECT 1 FROM schema_migrations WHERE filename=$1', [file])
      if (applied.rowCount) continue
      await db.query(await readFile(new URL(file, directory), 'utf8'))
      await db.query('INSERT INTO schema_migrations VALUES($1)', [file])
      console.log('Applied ' + file)
    }
    if (process.env.DATABASE_URL) {
      const role = decodeURIComponent(new URL(process.env.DATABASE_URL).username)
      if (!/^[a-z_][a-z0-9_]*$/.test(role)) throw new Error('Use a lowercase PostgreSQL login for DATABASE_URL.')
      const { rows: [runtime] } = await db.query('SELECT rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname=$1', [role])
      if (!runtime || runtime.rolsuper || runtime.rolcreatedb || runtime.rolcreaterole) throw new Error('DATABASE_URL must use an existing restricted PostgreSQL login.')
      await db.query('GRANT USAGE ON SCHEMA public TO "' + role + '"')
      const grantee = '"' + role + '"'
      await db.query('REVOKE ALL ON users,categories,products,orders,order_items,pickup_codes,order_events,sessions FROM ' + grantee)
      await db.query('GRANT SELECT,INSERT ON users,categories,products,orders,order_items,pickup_codes,order_events TO ' + grantee)
      await db.query('GRANT UPDATE ON categories,products TO ' + grantee)
      await db.query('GRANT UPDATE(name) ON users TO ' + grantee)
      await db.query('GRANT UPDATE(status) ON orders TO ' + grantee)
      await db.query('GRANT UPDATE(invalidated_at) ON pickup_codes TO ' + grantee)
      await db.query('GRANT SELECT,INSERT,DELETE ON sessions TO "' + role + '"')
      await db.query('GRANT SELECT ON inventory TO ' + grantee)
      await db.query('GRANT SELECT,INSERT ON inventory_reservations,payments,sales_transactions,reports TO ' + grantee)
      await db.query('GRANT UPDATE(closed_at,disposition) ON inventory_reservations TO ' + grantee)
      await db.query('GRANT UPDATE(acknowledged_at,confirmed_at,confirmed_by) ON payments TO ' + grantee)
      await db.query('GRANT UPDATE(reversed_at) ON sales_transactions TO ' + grantee)
      await db.query('GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO "' + role + '"')
    }
  })
} finally {
  await pool.end()
}
