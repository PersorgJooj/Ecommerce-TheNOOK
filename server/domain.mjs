import { createHash } from 'node:crypto'
import { z } from 'zod'
import { contactInput, newAccountInput } from '../shared/validation.mjs'
export { productInput } from '../shared/validation.mjs'

export const pickupLocation = 'NOOK demo counter · Pickup location and hours are placeholders'
export const digest = value => createHash('sha256').update(value).digest('hex')
export const id = z.coerce.number().int().positive().max(2147483647)
export const uuid = z.uuid()
export const login = newAccountInput.pick({ email: true, password: true })
export const lineItems = z.array(z.object({
  id, quantity: z.literal(1, 'Each listing is one garment. Add it to an order once.')
})).min(1).max(30).refine(lines => new Set(lines.map(line => line.id)).size === lines.length, 'Duplicate listings')

export const checkout = contactInput.extend({
  lines: lineItems, quote: z.string().regex(/^[0-9a-f]{64}$/), key: uuid,
  acknowledged: z.literal(true).optional()
})

export class HttpError extends Error {
  constructor(status, message, details = {}) {
    super(message)
    this.status = status
    this.errorCode = details.code
    this.fields = details.fields
  }
}
export function quoteFor(lines, products) {
  const rows = [...lines].sort((a, b) => a.id - b.id).map(line => {
    const product = products.find(item => item.id === line.id)
    if (!product || product.status !== 'published' || product.stock < line.quantity) {
      throw new HttpError(409, product ? product.name + ' has insufficient stock.' : 'A listing is unavailable.', { code: 'STOCK_CHANGED' })
    }
    return {
      id: product.id, sku: product.sku, name: product.name, size: product.size,
      color: product.color, condition: product.condition, price: product.price, quantity: line.quantity
    }
  })
  return { rows, total: rows.reduce((sum, row) => sum + row.price * row.quantity, 0), quote: digest(JSON.stringify(rows)) }
}
