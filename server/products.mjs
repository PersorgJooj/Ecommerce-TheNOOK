import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import multer from 'multer'
import sharp from 'sharp'
import { transaction } from './db.mjs'
import { HttpError, productInput } from './domain.mjs'
import { availableStock } from './inventory.mjs'

export const uploadDir = resolve(process.env.UPLOAD_DIR || 'runtime/uploads')
export const photos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 5, fields: 20 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new HttpError(400, 'Choose a JPEG, PNG or WebP image.', { fields: { [file.fieldname]: 'Choose a JPEG, PNG or WebP image.' } }))
    }
    callback(null, true)
  }
}).fields([{ name: 'front', maxCount: 1 }, { name: 'back', maxCount: 1 }, { name: 'details', maxCount: 3 }])

async function normalize(file) {
  try {
    const image = sharp(file.buffer, { limitInputPixels: 24_000_000 })
    const metadata = await image.metadata()
    if ('image/' + metadata.format !== file.mimetype || (metadata.pages || 1) !== 1) throw new Error()
    return await image.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer()
  } catch {
    throw new HttpError(400, 'An image is invalid or exceeds the supported dimensions.', { fields: { [file.fieldname]: 'This image could not be read or is too large. Choose another photo.' } })
  }
}

function removeUpload(path) {
  if (!/^\/uploads\/[0-9a-f-]{36}\.webp$/.test(path)) return Promise.resolve()
  return unlink(resolve(uploadDir, path.slice(9))).catch(error => {
    if (error.code !== 'ENOENT') console.error('Upload cleanup failed:', error.code)
  })
}

export async function saveProduct(pool, req, productId) {
  const input = productInput.parse(productId ? { ...req.body, stock: 0 } : req.body)
  const saved = []
  const replaced = []
  let result
  try {
    await mkdir(uploadDir, { recursive: true })
    const updated = {}
    for (const [slot, files] of Object.entries(req.files || {})) {
      updated[slot] = []
      for (const file of files) {
        const bytes = await normalize(file)
        const name = randomUUID() + '.webp'
        const path = '/uploads/' + name
        saved.push(path)
        await writeFile(resolve(uploadDir, name), bytes, { flag: 'wx' })
        updated[slot].push(path)
      }
    }
    result = await transaction(pool, async db => {
      const previous = productId
        ? (await db.query('SELECT * FROM products WHERE id=$1 FOR UPDATE', [productId])).rows[0]
        : undefined
      if (productId && !previous) throw new HttpError(404, 'Listing not found.')
      const front = updated.front?.[0] || previous?.front
      const back = updated.back?.[0] || previous?.back
      const details = updated.details || (req.body.clear_details === 'yes' ? [] : previous?.details || [])
      if (!front || !back) throw new HttpError(400, 'Add separate front and back photos.', { fields: {
        ...(!front && { front: 'Choose a front photo.' }), ...(!back && { back: 'Choose a back photo.' })
      } })
      if (input.status === 'published') {
        const generated = /^\/demo\/no-(00[1-9]|01[0-6])-(front|back)\.webp$/
        const fields = {}
        if (generated.test(front)) fields.front = 'Upload a real front photo.'
        if (generated.test(back)) fields.back = 'Upload a real back photo.'
        if (Object.keys(fields).length) throw new HttpError(400, 'Replace the generated photos before publishing.', { fields })
      }
      if (updated.front && previous) replaced.push(previous.front)
      if (updated.back && previous) replaced.push(previous.back)
      if (previous && details !== previous.details) replaced.push(...previous.details)
      const { identical: _identical, stock, ...fields } = input
      const values = { ...fields, ...(!previous && { stock }), front, back, details }
      const columns = Object.keys(values)
      const parameters = Object.values(values)
      const assignments = columns.map((column, index) => column + '=$' + (index + 1))
      const placeholders = columns.map((_, index) => '$' + (index + 1))
      const sql = productId
        ? 'UPDATE products SET ' + assignments.join(',') + ' WHERE id=$' + (parameters.push(productId))
        : 'INSERT INTO products(' + columns.join(',') + ') VALUES(' + placeholders.join(',') + ')'
      const { rows: [savedProduct] } = await db.query(sql + ' RETURNING id', parameters)
      const { rows: [product] } = await db.query(
        'SELECT p.*, ' + availableStock + ' FROM products p JOIN inventory i ON p.id=i.product_id WHERE p.id=$1', [savedProduct.id]
      )
      return product
    })
  } catch (error) {
    await Promise.all(saved.map(removeUpload))
    throw error
  }
  await Promise.all(replaced.map(removeUpload))
  return result
}
