import { createHash } from 'node:crypto'
import { z } from 'zod'

export const pickupLocation = 'NOOK demo counter · Pickup location and hours are placeholders'
export const digest = value => createHash('sha256').update(value).digest('hex')
export const text = max => z.string().trim().max(max)
export const required = max => text(max).min(1)
export const id = z.coerce.number().int().positive().max(2147483647)
export const uuid = z.uuid()
export const login = z.object({
  email: z.email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(10).refine(value => Buffer.byteLength(value) <= 72, 'Password exceeds 72 UTF-8 bytes')
})
export const lineItems = z.array(z.object({
  id, quantity: z.number().int().min(1).max(20)
})).min(1).max(30).refine(lines => new Set(lines.map(line => line.id)).size === lines.length, 'Duplicate listings')

export const checkout = z.object({
  lines: lineItems, quote: z.string().regex(/^[0-9a-f]{64}$/), key: uuid,
  contact: required(120), phone: z.string().trim().regex(/^[+0-9 ()-]{7,24}$/),
  notes: text(500).default(''), acknowledged: z.literal(true)
})

export const productInput = z.object({
  sku: required(40), name: required(120), category_id: id, brand: text(80).default(''),
  size: required(40), color: required(40), condition: z.enum(['Like new','Very good','Good','Fair']),
  measurements: text(250).default(''), description: required(1000), flaws: required(500),
  price: z.coerce.number().int().min(1).max(10000000),
  stock: z.coerce.number().int().min(0).max(1000), identical: z.enum(['yes','no']).default('no'),
  status: z.enum(['draft','published','archived'])
}).refine(value => value.stock <= 1 || value.identical === 'yes', 'Confirm that multiple pieces are identical')

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export function quoteFor(lines, products) {
  const rows = [...lines].sort((a, b) => a.id - b.id).map(line => {
    const product = products.find(item => item.id === line.id)
    if (!product || product.status !== 'published' || product.stock < line.quantity) {
      throw new HttpError(409, product ? product.name + ' has insufficient stock.' : 'A listing is unavailable.')
    }
    return {
      id: product.id, sku: product.sku, name: product.name, size: product.size,
      color: product.color, condition: product.condition, price: product.price, quantity: line.quantity
    }
  })
  return { rows, total: rows.reduce((sum, row) => sum + row.price * row.quantity, 0), quote: digest(JSON.stringify(rows)) }
}
