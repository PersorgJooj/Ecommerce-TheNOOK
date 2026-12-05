import 'dotenv/config'
import pg from 'pg'

export function makePool(connectionString) {
  if (!connectionString) throw new Error('Set DATABASE_URL or DATABASE_ADMIN_URL in .env.')
  return new pg.Pool({ connectionString })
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
