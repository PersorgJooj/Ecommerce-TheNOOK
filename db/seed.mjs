import bcrypt from 'bcryptjs'
import { makePool, transaction } from '../server/db.mjs'
import { login } from '../server/domain.mjs'
import { seedCatalog } from './catalog.mjs'

const accounts = [
  ['owner', 'NOOK Owner', process.env.DEMO_OWNER_EMAIL, process.env.DEMO_OWNER_PASSWORD],
  ['customer', 'Demo Customer', process.env.DEMO_CUSTOMER_EMAIL, process.env.DEMO_CUSTOMER_PASSWORD]
]
const pool = makePool(process.env.DATABASE_ADMIN_URL)
try {
  await transaction(pool, async db => {
    for (const [role, name, emailValue, passwordValue] of accounts) {
      if (!emailValue && !passwordValue) continue
      const { email, password } = login.parse({ email: emailValue, password: passwordValue })
      const existing = (await db.query('SELECT role FROM users WHERE email=$1', [email])).rows[0]
      if (existing && existing.role !== role) throw new Error('Demo account email already belongs to another role.')
      if (!existing) await db.query('INSERT INTO users(email,name,password_hash,role) VALUES($1,$2,$3,$4)', [email, name, await bcrypt.hash(password, 12), role])
    }
    await seedCatalog(db)
  })
  console.log('Demo catalog and configured accounts seeded.')
} finally {
  await pool.end()
}
