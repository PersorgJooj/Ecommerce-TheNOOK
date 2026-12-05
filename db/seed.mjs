import bcrypt from 'bcryptjs'
import { makePool, transaction } from '../server/db.mjs'
import { login } from '../server/domain.mjs'
import { garments } from './catalog.mjs'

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
    for (const category of new Set(garments.map(row => row[1]))) {
      await db.query('INSERT INTO categories(name) VALUES($1) ON CONFLICT DO NOTHING', [category])
    }
    for (const [index, [name, category, size, color, condition, pesos, stock, flaws]] of garments.entries()) {
      const sku = 'NO-' + String(index + 1).padStart(3, '0')
      const stem = '/demo/' + sku.toLowerCase()
      await db.query(
        `INSERT INTO products(sku,name,category_id,brand,size,color,condition,measurements,description,flaws,price,stock,front,back,status)
        VALUES($1,$2,(SELECT id FROM categories WHERE name=$3),'',$4,$5,$6,'',$7,$8,$9,$10,$11,$12,'published') ON CONFLICT(sku) DO NOTHING`,
        [sku,name,category,size,color,condition,'Fictional thrift listing. Images are illustrative demo assets.',flaws,pesos*100,stock,stem+'-front.webp',stem+'-back.webp'])
    }
  })
  console.log('Demo catalog and configured accounts seeded.')
} finally {
  await pool.end()
}
