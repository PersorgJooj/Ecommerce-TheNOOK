import { makePool, transaction } from '../server/db.mjs'
import { seedCatalog } from './catalog.mjs'

const pool = makePool(process.env.DATABASE_ADMIN_URL)
try {
  await transaction(pool, seedCatalog)
  console.log('Demo catalog refreshed. Existing listings and their inventory were preserved.')
} finally {
  await pool.end()
}
