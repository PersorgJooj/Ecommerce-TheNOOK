import 'dotenv/config'
import pg from 'pg'

export function makePool(connectionString) {
  if (!connectionString) throw new Error('Set DATABASE_URL or DATABASE_ADMIN_URL in .env.')
  return new pg.Pool({ connectionString, connectionTimeoutMillis: 4000 })
}

export async function transaction(pool, work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export function databaseFailure(error) {
  const code = error.code || ''
  if (['42P01', '42703', '42501'].includes(code)) {
    return 'The NOOK database schema or permissions are incomplete. Run the setup or database migration command, then retry.'
  }
  if (['3D000', '28000', '28P01'].includes(code)) {
    return 'NOOK could not sign in to its database. Check DATABASE_URL and the PostgreSQL account in .env.'
  }
  if (/^(08|53|57P)/.test(code) ||
      ['ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENOTFOUND', 'ETIMEDOUT'].includes(code) ||
      /connection (terminated|timeout)|timeout exceeded when trying to connect/i.test(error.message || '')) {
    return 'The NOOK database is unavailable. Start PostgreSQL and check the host and port in DATABASE_URL, then try again.'
  }
}
