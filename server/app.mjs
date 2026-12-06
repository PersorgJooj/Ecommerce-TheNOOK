import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import bcrypt from 'bcryptjs'
import express from 'express'
import multer from 'multer'
import { z, ZodError } from 'zod'
import { databaseFailure, makePool } from './db.mjs'
import { allowsOrigin, webConfig } from './local-config.mjs'
import { checkout, digest, HttpError, id, lineItems, uuid } from './domain.mjs'
import { categoryInput, fieldErrors, inventoryInput, newAccountInput, pickupCodeInput, profileInput, reportInput, signInInput } from '../shared/validation.mjs'
import { acknowledgeSimulatedPayment, changeOrder, createOrder, priceCart } from './orders.mjs'
import { photos, saveProduct, uploadDir } from './products.mjs'
import { adjustInventory, availableStock, expireReservations } from './inventory.mjs'
import { generateReport } from './reports.mjs'

const pool = makePool(process.env.DATABASE_URL)
const app = express()
const api = express.Router()
const { port, host, origin, secure, localUrl } = webConfig()
pool.on('error', error => console.error('Idle PostgreSQL connection lost:', error.code || error.name))
const cookieName = secure ? '__Host-nook-session' : 'nook-session'
const cookieOptions = { httpOnly: true, sameSite: 'strict', secure, path: '/' }
const dummyPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 12)

app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' })
  next()
})
app.use('/uploads', express.static(uploadDir, { index: false, dotfiles: 'deny', immutable: true, maxAge: '1d' }))
app.use('/uploads', (_req, res) => res.sendStatus(404))
app.use('/api', api)
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (!['GET', 'HEAD'].includes(req.method) && !allowsOrigin(req.get('origin'), req.get('host'), origin)) {
    return next(new HttpError(403, 'Open NOOK at ' + origin.origin + ' or check APP_ORIGIN in .env, then restart NOOK.'))
  }
  next()
})
api.get('/health', async (_req, res) => {
  await pool.query('SELECT u.id,s.token_hash FROM users u LEFT JOIN sessions s ON s.user_id=u.id LEFT JOIN payments p ON false LIMIT 0')
  res.json({ status: 'ok' })
})
api.use(express.json({ limit: '64kb' }))
api.use(async (req, _res, next) => {
  const cookie = req.headers.cookie?.split(/;\s*/).find(value => value.startsWith(cookieName + '='))?.split('=')[1]
  if (cookie && /^[a-f0-9]{64}$/.test(cookie)) {
    req.sessionHash = digest(cookie)
    const { rows: [user] } = await pool.query(
      'SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=$1 AND expires>now()', [req.sessionHash])
    req.user = user
  }
  next()
})

function role(name) {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Sign in to continue.'))
    if (name && req.user.role !== name) return next(new HttpError(403, 'This account cannot access that feature.'))
    next()
  }
}

function rateLimit(max, period, getKey) {
  const buckets = new Map()
  const cleanup = setInterval(() => {
    const now = Date.now()
    for (const [key, bucket] of buckets) if (bucket.end <= now) buckets.delete(key)
  }, period)
  cleanup.unref()
  return (req, _res, next) => {
    const key = getKey(req)
    const now = Date.now()
    let bucket = buckets.get(key)
    if (!bucket || bucket.end <= now) {
      bucket = { count: 0, end: now + period }
      buckets.set(key, bucket)
    }
    if (++bucket.count > max) return next(new HttpError(429, 'Too many attempts. Try again shortly.'))
    next()
  }
}

const limitAuth = rateLimit(25, 60_000, req => req.ip)
const limitPickup = rateLimit(15, 60_000, req => req.user.id)
const limitRedeem = rateLimit(15, 60_000, req => req.user.id)
api.get('/session', (req, res) => res.json(req.user || null))

async function setSession(req, res, user) {
  const token = randomBytes(32).toString('hex')
  if (req.sessionHash) await pool.query('DELETE FROM sessions WHERE token_hash=$1', [req.sessionHash])
  await pool.query('DELETE FROM sessions WHERE user_id=$1 AND expires<=now()', [user.id])
  await pool.query("INSERT INTO sessions VALUES($1,$2,now()+interval '7 days')", [digest(token), user.id])
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: 604800000 }).json(user)
}

api.post('/register', limitAuth, async (req, res) => {
  const input = newAccountInput.parse(req.body)
  const { rows: [user] } = await pool.query(
    'INSERT INTO users(email,name,password_hash) VALUES($1,$2,$3) RETURNING id,email,name,role',
    [input.email, input.name, await bcrypt.hash(input.password, 12)])
  await setSession(req, res, user)
})
api.post('/login', limitAuth, async (req, res) => {
  const input = signInInput.parse(req.body)
  const { rows: [record] } = await pool.query('SELECT * FROM users WHERE email=$1', [input.email])
  const correct = await bcrypt.compare(input.password, record?.password_hash || dummyPassword)
  if (!correct || !record) throw new HttpError(401, 'Email or password is incorrect.')
  const { password_hash: _hash, ...user } = record
  await setSession(req, res, user)
})
api.post('/logout', async (req, res) => {
  if (req.sessionHash) await pool.query('DELETE FROM sessions WHERE token_hash=$1', [req.sessionHash])
  res.clearCookie(cookieName, cookieOptions).json({ ok: true })
})
api.patch('/account', role(), async (req, res) => {
  const { name } = profileInput.parse(req.body)
  const { rows: [user] } = await pool.query('UPDATE users SET name=$1 WHERE id=$2 RETURNING id,email,name,role', [name, req.user.id])
  res.json(user)
})

const productSelect = 'SELECT p.*, c.name AS category, ' + availableStock +
  ' FROM products p JOIN categories c ON c.id=p.category_id JOIN inventory i ON i.product_id=p.id'
api.get('/categories', async (_req, res) => res.json((await pool.query('SELECT * FROM categories ORDER BY name')).rows))
api.get('/products', async (_req, res) => res.json((await pool.query(productSelect + " WHERE p.status='published' ORDER BY p.created_at DESC,p.id")).rows))
api.get('/products/:id', async (req, res) => {
  const { rows: [product] } = await pool.query(productSelect + " WHERE p.id=$1 AND p.status='published'", [id.parse(req.params.id)])
  if (!product) throw new HttpError(404, 'Listing is unavailable.')
  res.json(product)
})
api.post('/quote', role('customer'), async (req, res) => {
  const lines = lineItems.parse(req.body)
  await expireReservations(pool)
  res.json(await priceCart(pool, lines))
})
api.post('/orders', role('customer'), async (req, res) => res.json(await createOrder(pool, req.user, checkout.parse(req.body))))
api.get('/orders', role('customer'), async (req, res) => {
  res.json((await pool.query('SELECT id,total,status,created_at FROM orders WHERE user_id=$1 ORDER BY created_at DESC', [req.user.id])).rows)
})
api.post('/orders/:id/payment-acknowledgement', role('customer'), async (req, res) => {
  await acknowledgeSimulatedPayment(pool, uuid.parse(req.params.id), req.user.id)
  res.json({ acknowledged: true })
})
api.get('/orders/:id', role('customer'), async (req, res) => {
  const { rows: [order] } = await pool.query(
    "SELECT o.id,o.status,o.total,o.created_at,o.pickup_location,o.payment_status,o.contact,o.phone,o.legacy_stock_deducted,o.reservation_expires_at,p.acknowledged_at AS simulated_payment_acknowledged_at,p.confirmed_at AS simulated_payment_confirmed_at, CASE WHEN o.status='ready_for_pickup' THEN pc.code END AS code FROM orders o LEFT JOIN payments p ON p.order_id=o.id LEFT JOIN pickup_codes pc ON pc.order_id=o.id AND pc.invalidated_at IS NULL WHERE o.id=$1 AND o.user_id=$2",
    [uuid.parse(req.params.id), req.user.id])
  if (!order) throw new HttpError(404, 'Order not found.')
  const { rows } = await pool.query('SELECT snapshot FROM order_items WHERE order_id=$1 ORDER BY product_id', [order.id])
  res.json({ ...order, items: rows.map(row => row.snapshot) })
})

api.use('/owner', role('owner'))
api.get('/owner/products', async (_req, res) => res.json((await pool.query(productSelect + ' ORDER BY p.id')).rows))
api.post('/owner/products', photos, async (req, res) => res.status(201).json(await saveProduct(pool, req)))
api.patch('/owner/products/:id', photos, async (req, res) => res.json(await saveProduct(pool, req, id.parse(req.params.id))))
api.patch('/owner/inventory/:id', async (req, res) => {
  const productId = id.parse(req.params.id)
  await adjustInventory(pool, productId, inventoryInput.parse(req.body))
  res.json((await pool.query(productSelect + ' WHERE p.id=$1', [productId])).rows[0])
})
api.post('/owner/categories', async (req, res) => {
  const name = categoryInput.parse(req.body).name
  res.json((await pool.query('INSERT INTO categories(name) VALUES($1) RETURNING *', [name])).rows[0])
})
api.patch('/owner/categories/:id', async (req, res) => {
  const { rows: [category] } = await pool.query('UPDATE categories SET name=$1 WHERE id=$2 RETURNING *', [categoryInput.parse(req.body).name, id.parse(req.params.id)])
  if (!category) throw new HttpError(404, 'Category not found.')
  res.json(category)
})
api.get('/owner/customers', async (_req, res) => res.json((await pool.query(
  "SELECT u.id,u.name,u.email,count(o.id)::int AS orders FROM users u LEFT JOIN orders o ON o.user_id=u.id WHERE u.role='customer' GROUP BY u.id ORDER BY u.name")).rows))
api.get('/owner/orders', async (_req, res) => res.json((await pool.query(
  'SELECT o.id,o.contact,o.phone,o.notes,o.status,o.total,o.created_at,o.legacy_stock_deducted,o.reservation_expires_at,p.acknowledged_at AS simulated_payment_acknowledged_at,p.confirmed_at AS simulated_payment_confirmed_at,json_agg(i.snapshot ORDER BY i.product_id) AS items FROM orders o JOIN order_items i ON o.id=i.order_id LEFT JOIN payments p ON p.order_id=o.id GROUP BY o.id,p.acknowledged_at,p.confirmed_at ORDER BY o.created_at DESC')).rows))
api.post('/owner/pickup/lookup', limitPickup, async (req, res) => {
  const { rows: [order] } = await pool.query(
    "SELECT o.id,o.contact,o.total FROM pickup_codes p JOIN orders o ON p.order_id=o.id WHERE p.code=$1 AND p.invalidated_at IS NULL AND o.status='ready_for_pickup'", [pickupCodeInput.parse(req.body).code])
  if (!order) throw new HttpError(404, 'No active pickup matches this code.', { fields: { code: 'No active pickup matches this code.' } })
  res.json(order)
})
function limitHandover(req, res, next) {
  if (req.body?.action === 'complete') return limitRedeem(req, res, next)
  next()
}
api.post('/owner/orders/:id/transition', limitHandover, async (req, res) => {
  const action = z.enum(['approve', 'prepare', 'ready', 'complete', 'cancel', 'reject']).parse(req.body.action)
  const code = action === 'complete' ? pickupCodeInput.parse(req.body).code : undefined
  if (action === 'complete' && req.body.confirmed !== true) throw new HttpError(400, 'Confirm the handover.')
  res.json(await changeOrder(pool, uuid.parse(req.params.id), req.user, action, code))
})
api.get('/owner/reports', async (req, res) => {
  res.json(await generateReport(pool, reportInput.parse(req.query)))
})
api.post('/owner/reports', async (req, res) => {
  res.status(201).json(await generateReport(pool, reportInput.parse(req.body), req.user.id))
})
api.get('/owner/reports/saved', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id,generated_at,filters FROM reports WHERE owner_id=$1 ORDER BY id DESC LIMIT 30', [req.user.id]
  )
  res.json(rows)
})
api.get('/owner/reports/saved/:id', async (req, res) => {
  const reportId = z.string().regex(/^[1-9][0-9]{0,17}$/).parse(req.params.id)
  const { rows: [report] } = await pool.query(
    'SELECT id,generated_at,summary_data FROM reports WHERE id=$1 AND owner_id=$2', [reportId, req.user.id]
  )
  if (!report) throw new HttpError(404, 'Saved report not found.')
  res.json({ ...report.summary_data, id: report.id, generated_at: report.generated_at })
})

api.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found.')))
if (existsSync('dist/index.html')) {
  app.use(express.static(resolve('dist'), { index: false }))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')))
}
app.use((error, _req, res, _next) => {
  if (error instanceof ZodError) return res.status(400).json({ error: 'Check the submitted information and try again.', fields: fieldErrors(error) })
  if (error instanceof multer.MulterError) {
    const message = 'Choose JPEG, PNG or WebP photos up to 6 MB each. Use one front, one back, and up to three detail photos.'
    const fields = ['front', 'back', 'details'].includes(error.field) ? { [error.field]: message } : undefined
    return res.status(400).json({ error: message, fields })
  }
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message, code: error.errorCode, fields: error.fields })
  if (error.code === '23505') {
    const conflicts = {
      users_email_key: ['email', 'An account with that email already exists.'],
      products_sku_key: ['sku', 'This item SKU is already in use.'],
      categories_name_key: ['name', 'A category with this name already exists.']
    }
    const conflict = conflicts[error.constraint]
    if (conflict) {
      const [field, message] = conflict
      return res.status(409).json({ error: message, fields: { [field]: message } })
    }
    return res.status(409).json({ error: 'This record already exists. Refresh and try again.' })
  }
  if (error.code === '23503') return res.status(400).json({ error: 'Choose an existing category.', fields: { category_id: 'Choose an existing category.' } })
  if (error.status === 400 || error.status === 413) return res.status(error.status).json({ error: 'Invalid request body.' })
  const databaseMessage = databaseFailure(error)
  if (databaseMessage) {
    console.error('PostgreSQL request failed:', error.code || error.name)
    return res.status(503).json({ error: databaseMessage })
  }
  console.error('Request failed:', error.code || error.name)
  res.status(500).json({ error: 'The request failed. Try again.' })
})

const server = app.listen(port, host, () => console.log('NOOK API listening at ' + localUrl))
async function sweepReservations() {
  try { await expireReservations(pool) }
  catch (error) { console.error('Reservation expiry failed:', error.code || error.name) }
}
void sweepReservations()
const expiryTimer = setInterval(() => void sweepReservations(), 15_000)
for (const signal of ['SIGTERM','SIGINT']) process.once(signal, () => {
  clearInterval(expiryTimer)
  server.close(() => pool.end())
})
